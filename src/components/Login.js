import React, { useState } from "react";
import axios from "axios";
import { Link, useNavigate } from "react-router-dom"; 
import "./Login.css";

const Login = () => {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const navigate = useNavigate(); 

  const handleLogin = async () => {
    try {
      const response = await axios.post("http://localhost:5000/api/login", {
        email,
        password,
      });

      if (response && response.data) {
        alert("Giriş başarılı!");
        navigate("/message");
      } else {
        alert("Beklenmedik bir hata oluştu.");
      }
    } catch (error) {
      if (error.response && error.response.data) {
        alert(error.response.data); 
      } else {
        alert("Sunucuya bağlanılamadı. Lütfen tekrar deneyin.");
      }
    }
  };

  return (
    <div className="container">
      <div className="form-box">
        <h2>Giriş Yap</h2>
        <input
          type="email"
          placeholder="Email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
        />
        <input
          type="password"
          placeholder="Şifre"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
        />
        <button onClick={handleLogin}>Giriş Yap</button>
        <div className="link-box">
          <span>Hesabınız yok mu? </span>
          <Link to="/register">Kayıt Ol</Link>
        </div>
      </div>
    </div>
  );
};

export default Login;
