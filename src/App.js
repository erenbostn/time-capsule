import React from "react";
import { BrowserRouter as Router, Routes, Route, Navigate } from "react-router-dom";
import Register from "./components/Register";
import Login from "./components/Login";
import Message from "./components/Message";
import ManageMessages from "./components/ManageMessages";
function App() {
  return (
    <Router>
      <Routes>
        {}
        <Route path="/" element={<Navigate to="/login" />} />
        <Route path="/register" element={<Register />} />
        <Route path="/login" element={<Login />} />
        <Route path="/message" element={<Message />} />
        <Route path="/manage-messages" element={<ManageMessages />} />
      </Routes>
    </Router>
  );
}

export default App;
