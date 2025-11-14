import os
from dotenv import load_dotenv
import mysql.connector

load_dotenv(override=False)

DB_HOST = os.getenv("DB_HOST", "10.194.205.41")
DB_PORT = int(os.getenv("DB_PORT", "3307"))
DB_USER = os.getenv("DB_USER", "root")
DB_PASSWORD = os.getenv("DB_PASSWORD", "admon")
DB_NAME = os.getenv("DB_NAME", "payments_ms")

print(f"[payments-ms] DB => host={DB_HOST} port={DB_PORT} db={DB_NAME} user={DB_USER}")

def get_connection():
    return mysql.connector.connect(
        host=DB_HOST, port=DB_PORT, user=DB_USER,
        password=DB_PASSWORD, database=DB_NAME
    )
