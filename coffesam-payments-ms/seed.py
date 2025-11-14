import hashlib
import mysql.connector
from db import get_connection

def hash_pan(pan: str):
    return hashlib.sha256(pan.encode()).hexdigest()

def seed_cards():
    conn = get_connection()
    cur = conn.cursor()

    cards = [
        ("Juan Pérez", "4111111111111111", "12", "28", 1500000, "active"),
        ("María López", "5555555555554444", "09", "27", 50000, "active"),
        ("Luis Gómez", "4000000000000002", "07", "25", 0, "blocked")
    ]

    for name, pan, mm, yy, balance, status in cards:
        pan_hash = hash_pan(pan)
        last4 = pan[-4:]
        cur.execute("""
            INSERT INTO cards (holder_name, pan_hash, last4, exp_mm, exp_yy, balance_cents, status)
            VALUES (%s, %s, %s, %s, %s, %s, %s)
            ON DUPLICATE KEY UPDATE holder_name=VALUES(holder_name);
        """, (name, pan_hash, last4, mm, yy, balance, status))

    conn.commit()
    cur.close()
    conn.close()
    print("✅ Tarjetas insertadas correctamente.")

if __name__ == "__main__":
    seed_cards()
