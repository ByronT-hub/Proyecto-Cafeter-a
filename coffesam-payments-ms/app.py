from flask import Flask, request, jsonify
from flask_cors import CORS
import hashlib, random, string, os, datetime
from db import get_connection

app = Flask(__name__)
CORS(app)

# ----------------- Helpers -----------------
def generate_auth_code(length=8):
    return ''.join(random.choices(string.ascii_uppercase + string.digits, k=length))

def luhn_ok(pan: str) -> bool:
    digits = ''.join(ch for ch in pan if ch.isdigit())
    if len(digits) < 12:  # mínimo razonable
        return False
    s, alt = 0, False
    for d in digits[::-1]:
        n = int(d)
        if alt:
            n *= 2
            if n > 9:
                n -= 9
        s += n
        alt = not alt
    return s % 10 == 0

def infer_brand(pan: str) -> str | None:
    p = ''.join(ch for ch in pan if ch.isdigit())
    if p.startswith('4'):
        return 'visa'
    if p[:2] in {f'{x}' for x in range(51, 56)} or (p[:4].isdigit() and 2221 <= int(p[:4]) <= 2720):
        return 'mastercard'
    if p.startswith('34') or p.startswith('37'):
        return 'amex'
    return None

def mm_yy_ok(mm: str, yy: str) -> bool:
    if not (mm.isdigit() and yy.isdigit()):
        return False
    m, y = int(mm), int(yy)
    if not (1 <= m <= 12):
        return False
    # comparar contra fecha actual (yy de 2 dígitos)
    now = datetime.datetime.now()
    y2 = now.year % 100
    m2 = now.month
    # válido si la tarjeta no está vencida a hoy
    return (y > y2) or (y == y2 and m >= m2)

def insert_auth(cur, merchant_ref, amount_cents, currency, pan_hash, last4, result, reason=None, auth_code=None):
    cur.execute(
        """
        INSERT INTO authorizations (merchant_ref, amount_cents, currency, pan_hash, last4, result, reason, auth_code)
        VALUES (%s,%s,%s,%s,%s,%s,%s,%s)
        """,
        (merchant_ref, amount_cents, currency, pan_hash, last4, result, reason, auth_code),
    )

# ----------------- Endpoint -----------------
@app.route("/api/cards/authorize", methods=["POST"])
def authorize_card():
    data = request.get_json(force=True)
    conn = None
    cur = None
    try:
        card = data.get("card", {}) or {}
        amount_cents = int(data.get("amount_cents", 0))
        currency = data.get("currency", "GTQ")
        merchant_ref = data.get("merchant_ref")

        pan = (card.get("pan") or "").strip()
        exp_mm = (card.get("exp_mm") or "").strip()
        exp_yy = (card.get("exp_yy") or "").strip()

        # -------- Formato / Luhn / Fecha básica ----------
        if not pan or not exp_mm or not exp_yy:
            return jsonify({"result": "declined", "reason": "invalid_format"}), 400
        if not luhn_ok(pan):
            return jsonify({"result": "declined", "reason": "invalid_format"}), 200
        if not mm_yy_ok(exp_mm, exp_yy):
            # Aquí es fecha vencida respecto a HOY
            return jsonify({"result": "declined", "reason": "card_expired"}), 200

        # ========= TARJETAS DE LABORATORIO (hardcodeadas) =========
        pan_digits = "".join(ch for ch in pan if ch.isdigit())
        brand = infer_brand(pan_digits) or "card"
        last4_lab = pan_digits[-4:] if len(pan_digits) >= 4 else None

        # 1) Tarjeta APROBADA de prueba
        if pan_digits == "4111111111111111":
            auth_code = generate_auth_code()
            return (
                jsonify(
                    {
                        "result": "approved",
                        "auth_code": auth_code,
                        "last4": last4_lab,
                        "brand": brand,
                    }
                ),
                200,
            )

        # 2) Tarjeta de FONDOS INSUFICIENTES de prueba
        if pan_digits == "5100000000000008":
            return (
                jsonify(
                    {
                        "result": "declined",
                        "reason": "insufficient_funds",
                        "last4": last4_lab,
                        "brand": brand,
                    }
                ),
                200,
            )

        # 3) Tarjeta BLOQUEADA de prueba
        if pan_digits == "5555555555554444":
            return (
                jsonify(
                    {
                        "result": "declined",
                        "reason": "card_blocked",
                        "last4": last4_lab,
                        "brand": brand,
                    }
                ),
                200,
            )

        # ========= FIN TARJETAS DE LABORATORIO =========

        # A partir de aquí se usa la lógica con base de datos
        pan_hash = hashlib.sha256(pan.encode()).hexdigest()
        brand = infer_brand(pan) or "card"
        last4 = pan[-4:]

        conn = get_connection()
        cur = conn.cursor(dictionary=True)

        # Buscar tarjeta en la tabla cards
        cur.execute("SELECT * FROM cards WHERE pan_hash=%s", (pan_hash,))
        card_row = cur.fetchone()

        if not card_row:
            insert_auth(
                cur,
                merchant_ref,
                amount_cents,
                currency,
                pan_hash,
                last4,
                "declined",
                reason="card_not_found",
            )
            conn.commit()
            return jsonify({"result": "declined", "reason": "card_not_found"}), 200

        # ⚠ PRIMERO: si NO está activa -> BLOQUEADA
        if card_row["status"] != "active":
            insert_auth(
                cur,
                merchant_ref,
                amount_cents,
                currency,
                pan_hash,
                last4,
                "declined",
                reason="card_blocked",
            )
            conn.commit()
            return jsonify({"result": "declined", "reason": "card_blocked"}), 200

        # (Opcional) coherencia con expiración guardada en DB
        try:
            db_mm = int(card_row["exp_mm"])
            db_yy = int(card_row["exp_yy"])
            in_mm = int(exp_mm)
            in_yy = int(exp_yy)
            if (in_yy, in_mm) != (db_yy, db_mm):
                insert_auth(
                    cur,
                    merchant_ref,
                    amount_cents,
                    currency,
                    pan_hash,
                    last4,
                    "declined",
                    reason="invalid_expiry",
                )
                conn.commit()
                return jsonify({"result": "declined", "reason": "invalid_expiry"}), 200
        except Exception:
            pass

        # Fondos
        if int(card_row["balance_cents"]) < amount_cents:
            insert_auth(
                cur,
                merchant_ref,
                amount_cents,
                currency,
                pan_hash,
                last4,
                "declined",
                reason="insufficient_funds",
            )
            conn.commit()
            return jsonify({"result": "declined", "reason": "insufficient_funds"}), 200

        # Aprobado: descontar y registrar
        auth_code = generate_auth_code()
        new_balance = int(card_row["balance_cents"]) - amount_cents
        cur.execute(
            "UPDATE cards SET balance_cents=%s WHERE id=%s",
            (new_balance, card_row["id"]),
        )
        insert_auth(
            cur,
            merchant_ref,
            amount_cents,
            currency,
            pan_hash,
            last4,
            "approved",
            auth_code=auth_code,
        )
        conn.commit()

        return (
            jsonify(
                {
                    "result": "approved",
                    "auth_code": auth_code,
                    "last4": last4,
                    "brand": brand,
                }
            ),
            200,
        )

    except Exception as e:
        # Registrar error también
        try:
            if conn:
                if cur is None:
                    cur = conn.cursor()
                insert_auth(
                    cur,
                    data.get("merchant_ref"),
                    int(data.get("amount_cents", 0)),
                    data.get("currency", "GTQ"),
                    hashlib.sha256(
                        (data.get("card", {}).get("pan", "")).encode()
                    ).hexdigest()
                    if data.get("card", {}).get("pan")
                    else None,
                    (data.get("card", {}).get("pan", "")[-4:]
                     if data.get("card", {}).get("pan")
                     else None),
                    "error",
                    reason=str(e)[:255],
                )
                conn.commit()
        except:
            pass
        return jsonify({"result": "error", "message": str(e)}), 500
    finally:
        try:
            if cur:
                cur.close()
            if conn:
                conn.close()
        except:
            pass

if __name__ == "__main__":
    app.run(host="0.0.0.0", port=int(os.getenv("PORT", "5055")), debug=False)
