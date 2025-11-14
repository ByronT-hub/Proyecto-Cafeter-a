module.exports = {
  apps: [
    {
      name: "coffesam-payments-ms",
      script: "app.py",
      cwd: "/mnt/c/Users/Byron Tobar/Documents/Laravel puro/coffesam-payments-ms",
      interpreter: "./.venv/bin/python",
      watch: false,
      env: {
        DB_HOST: "10.194.205.41",
        DB_USER: "root",
        DB_PASSWORD: "admon",
        DB_NAME: "payments_ms",
        DB_PORT: 3307,
        PORT: 5055,
        FLASK_ENV: "production",
        PYTHONUNBUFFERED: "1"
      }
    }
  ]
}

