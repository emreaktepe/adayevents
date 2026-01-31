@echo off
echo 🚀 Starting Bilgi Mezun Email Service...
echo.

cd email-service

echo 📦 Installing dependencies...
call npm install

echo.
echo 📧 Starting email service on port 3001...
echo 💡 Make sure to update email-service\.env with your SMTP credentials!
echo.

call npm start


