import { createRef, useState } from "react";
import { Link } from "react-router-dom";
import Alerta from "../components/Alerta";
import { useAuth } from "../hooks/useAuth";

export default function Login() {
  const emailRef = createRef();
  const passwordRef = createRef();

  const [errores, setErrores] = useState([]);
  const { login } = useAuth({
    middleware: "guest",
    url: "/",
  });

  const handleSubmit = async (e) => {
    e.preventDefault();

    const datos = {
      email: emailRef.current.value,
      password: passwordRef.current.value,
    };

    login(datos, setErrores);
  };

  return (
   
      <div className="w-full max-w-md bg-slate-900/90 shadow-2xl rounded-2xl px-6 py-8 border border-slate-800/80 backdrop-blur">
        {/* Título */}
        <h1 className="text-3xl font-black text-center text-white">
          Iniciar Sesión
        </h1>
        <p className="text-center text-slate-400 text-sm mt-1">
          Para crear un pedido debes iniciar sesión
        </p>

        {/* Formulario */}
        <form onSubmit={handleSubmit} noValidate className="mt-6 space-y-4">
          {errores &&
            errores.map((error, i) => <Alerta key={i}>{error}</Alerta>)}

          <div>
            <label className="text-slate-100 text-sm" htmlFor="email">
              Email:
            </label>
            <input
              type="email"
              id="email"
              className="mt-2 w-full p-3 bg-slate-950/70 border border-slate-700 rounded-lg text-slate-100 placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 text-sm"
              placeholder="Tu Email"
              ref={emailRef}
            />
          </div>

          <div>
            <label className="text-slate-100 text-sm" htmlFor="password">
              Password:
            </label>
            <input
              type="password"
              id="password"
              className="mt-2 w-full p-3 bg-slate-950/70 border border-slate-700 rounded-lg text-slate-100 placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 text-sm"
              placeholder="Tu Password"
              ref={passwordRef}
            />
          </div>

          <input
            type="submit"
            value="Iniciar Sesión"
            className="bg-indigo-600 hover:bg-indigo-700 text-white w-full mt-3 p-3 uppercase font-bold cursor-pointer rounded-lg shadow-lg shadow-indigo-500/30 text-sm tracking-wide"
          />
        </form>

        {/* Link */}
        <nav className="mt-6 text-center">
          <Link
            to="/auth/registro"
            className="text-indigo-400 hover:text-indigo-300 hover:underline text-sm"
          >
            ¿No tienes cuenta? Crea una
          </Link>
        </nav>
      </div>
   
  );
}
