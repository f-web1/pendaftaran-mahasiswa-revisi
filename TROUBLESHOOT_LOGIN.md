# Troubleshoot Login Admin

Akun admin demo:

```text
Email    : admin@example.com
Password : admin123
```

Jika login gagal, jalankan ulang seed karena script ini akan membuat / mereset password admin ke `admin123`:

```powershell
python -m app.seed
```

Tes backend:

```powershell
Invoke-RestMethod -Uri http://127.0.0.1:8000/health
```

Tes login langsung ke API:

```powershell
Invoke-RestMethod -Method Post `
  -Uri http://127.0.0.1:8000/auth/login `
  -ContentType "application/json" `
  -Body '{"email":"admin@example.com","password":"admin123"}'
```

Jika keluar `access_token`, backend sudah benar dan frontend tinggal dibuka dari:

```text
http://127.0.0.1:5500/login.html
```
