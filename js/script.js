/* =========================================================
   EducaTech Instituto Superior — Script EXTERNO (js/script.js)
   Interactividad: validación del formulario, simulación de
   envío (POST / GET), menú dinámico y ayudas visuales.
   ========================================================= */
"use strict";


/* ---------------------------------------------------------
   1. VARIABLES, CONSTANTES Y TIPOS DE DATOS
   --------------------------------------------------------- */
const REGLAS = {                                   // objeto
  nombreMin: 3,                                    // number
  nombrePatron: /^[A-Za-zÁÉÍÓÚÜÑáéíóúüñ'\s]+$/,    // expresión regular
  correoPatron: /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/,
  telefonoPatron: /^9\d{8}$/,                      // celular: 9 dígitos que empiezan con 9
  edadMin: 16,
  edadMax: 65
};
const MAX_CONSULTA = 200;
const CLAVE_ALMACEN = "educatech_registros";       // string
const ETIQUETAS = {                                // texto que se muestra en el resumen
  nombre: "Nombre",
  correo: "Correo",
  telefono: "Teléfono",
  edad: "Edad",
  programa: "Programa",
  modalidad: "Modalidad",
  consulta: "Consulta",
  terminos: "Términos aceptados",
  boletin: "Recibir novedades"
};

let intentosFallidos = 0;                          // variable que cambia con el tiempo

/* Referencias a elementos del DOM */
const barra = document.querySelector(".barra");
const btnSubir = document.getElementById("btn-subir");
const formulario = document.getElementById("form-registro");
const alertaForm = document.getElementById("alerta-formulario");
const btnEnviar = document.getElementById("btn-enviar");
const selectPrograma = document.getElementById("programa");
const inputTelefono = document.getElementById("telefono");
const textoConsulta = document.getElementById("consulta");
const contadorTexto = document.getElementById("contador-consulta");
const camposTexto = ["nombre", "correo", "telefono", "edad", "programa"]   // arreglo
  .map(function (id) { return document.getElementById(id); });
const modalElemento = document.getElementById("modal-confirmacion");
const modalConfirmacion = (typeof bootstrap !== "undefined")               // operador ternario
  ? new bootstrap.Modal(modalElemento)
  : null;


/* ---------------------------------------------------------
   2. FUNCIONES DE VALIDACIÓN
   Cada función devuelve "" si el dato es correcto o el
   mensaje de error si no lo es.
   --------------------------------------------------------- */
function validarCampo(campo) {
  const valor = campo.value.trim();

  switch (campo.id) {                              // estructura de control: switch
    case "nombre":
      if (valor === "") return "Ingresa tu nombre completo.";
      if (valor.length < REGLAS.nombreMin) return "El nombre es demasiado corto.";
      if (!REGLAS.nombrePatron.test(valor)) return "Usa solo letras y espacios.";
      if (valor.split(/\s+/).length < 2) return "Escribe tu nombre y tu apellido.";
      return "";

    case "correo":
      if (valor === "") return "Ingresa tu correo electrónico.";
      if (!REGLAS.correoPatron.test(valor)) return "Escribe un correo válido, por ejemplo nombre@dominio.com.";
      return "";

    case "telefono": {
      const digitos = valor.replace(/\s+/g, "");
      if (digitos === "") return "Ingresa tu número de celular.";
      if (!REGLAS.telefonoPatron.test(digitos)) return "Debe tener 9 dígitos y empezar con 9.";
      return "";
    }

    case "edad": {
      if (valor === "") return "Ingresa tu edad.";
      const edad = Number(valor);                  // conversión de string a number
      if (!Number.isInteger(edad)) return "La edad debe ser un número entero.";
      if (edad < REGLAS.edadMin || edad > REGLAS.edadMax) {   // operadores de comparación y lógicos
        return "La edad debe estar entre " + REGLAS.edadMin + " y " + REGLAS.edadMax + " años.";
      }
      return "";
    }

    case "programa":
      return valor === "" ? "Selecciona un programa de interés." : "";

    default:
      return "";
  }
}

/* Aplica las clases de Bootstrap (is-valid / is-invalid) y muestra el mensaje */
function marcarCampo(campo, mensaje) {
  const retro = campo.parentElement.querySelector(".invalid-feedback");
  const hayError = mensaje !== "";

  campo.classList.toggle("is-invalid", hayError);
  campo.classList.toggle("is-valid", !hayError);
  campo.setAttribute("aria-invalid", hayError ? "true" : "false");
  if (retro) {
    retro.textContent = mensaje;                   // manipulación del DOM
  }
  return !hayError;                                // true si el campo es válido
}

function validarModalidad() {
  const elegida = formulario.querySelector('input[name="modalidad"]:checked');
  const aviso = document.getElementById("error-modalidad");
  aviso.hidden = elegida !== null;
  aviso.textContent = elegida ? "" : "Elige una modalidad de estudio.";
  return elegida !== null;
}

function validarTerminos() {
  const aceptado = document.getElementById("terminos").checked;
  const aviso = document.getElementById("error-terminos");
  aviso.hidden = aceptado;
  aviso.textContent = aceptado ? "" : "Debes aceptar los términos para continuar.";
  return aceptado;
}

/* Valida todo el formulario y devuelve la lista de campos con error */
function validarFormulario() {
  const conError = [];

  camposTexto.forEach(function (campo) {
    if (!marcarCampo(campo, validarCampo(campo))) {
      conError.push(campo);
    }
  });
  if (!validarModalidad()) {
    conError.push(document.getElementById("mod-presencial"));
  }
  if (!validarTerminos()) {
    conError.push(document.getElementById("terminos"));
  }
  return conError;
}


/* ---------------------------------------------------------
   3. AVISOS Y DATOS DEL FORMULARIO
   --------------------------------------------------------- */
function mostrarAlerta(texto, tipo) {
  const caja = document.createElement("div");      // crear elemento
  caja.className = "alert alert-" + tipo + " mb-0";
  caja.textContent = texto;                        // textContent evita inyectar HTML
  alertaForm.replaceChildren(caja);
}

function limpiarAlerta() {
  alertaForm.replaceChildren();
}

function obtenerDatos() {
  const fd = new FormData(formulario);
  return {
    nombre: fd.get("nombre").trim().replace(/\s+/g, " "),   // string
    correo: fd.get("correo").trim().toLowerCase(),
    telefono: fd.get("telefono").replace(/\s+/g, ""),
    edad: Number(fd.get("edad")),                           // number
    programa: fd.get("programa"),
    modalidad: fd.get("modalidad"),
    consulta: (fd.get("consulta") || "").trim(),
    terminos: fd.get("terminos") === "si",                  // boolean
    boletin: fd.get("boletin") === "si"
  };
}

function formatearValor(valor) {
  if (typeof valor === "boolean") return valor ? "Sí" : "No";
  if (valor === "") return "—";
  return String(valor);
}


/* ---------------------------------------------------------
   4. SIMULACIÓN DEL PROCESAMIENTO (POST y GET)
   --------------------------------------------------------- */
function cuerpoCodificado(datos) {
  const comoTexto = {};
  for (const [clave, valor] of Object.entries(datos)) {    // for...of: recorre pares clave/valor
    comoTexto[clave] = String(valor);
  }
  return new URLSearchParams(comoTexto).toString();        // nombre=Juan+P%C3%A9rez&correo=...
}

function simularPost(datos) {
  const cuerpo = cuerpoCodificado(datos);
  return [
    "POST /api/registro HTTP/1.1",
    "Host: www.educatech.edu.pe",
    "Content-Type: application/x-www-form-urlencoded",
    "Content-Length: " + cuerpo.length,
    "",
    cuerpo,
    "",
    "→ 200 OK (respuesta simulada)"
  ].join("\n");
}

function simularGet(datos) {
  return [
    "GET /api/registro?" + cuerpoCodificado(datos) + " HTTP/1.1",
    "Host: www.educatech.edu.pe",
    "",
    "→ 200 OK (respuesta simulada)"
  ].join("\n");
}

function guardarRegistro(datos) {
  try {
    const previos = JSON.parse(localStorage.getItem(CLAVE_ALMACEN) || "[]");
    previos.push(Object.assign({}, datos, { fecha: new Date().toISOString() }));
    localStorage.setItem(CLAVE_ALMACEN, JSON.stringify(previos));
    return previos.length;
  } catch (error) {
    return -1;                                     // el navegador no permite guardar
  }
}

function mostrarConfirmacion(datos, totalGuardados) {
  const primerNombre = datos.nombre.split(" ")[0];
  document.getElementById("modal-saludo").textContent =
    "Gracias, " + primerNombre + ". Un asesor te escribirá a " + datos.correo +
    " o te llamará al " + datos.telefono + ".";

  const lista = document.getElementById("modal-resumen");
  lista.replaceChildren();
  for (const [clave, etiqueta] of Object.entries(ETIQUETAS)) {
    const dt = document.createElement("dt");
    dt.className = "col-sm-4";
    dt.textContent = etiqueta;
    const dd = document.createElement("dd");
    dd.className = "col-sm-8";
    dd.textContent = formatearValor(datos[clave]);
    lista.append(dt, dd);
  }

  document.getElementById("salida-post").textContent = simularPost(datos);
  document.getElementById("salida-get").textContent = simularGet(datos);
  document.getElementById("modal-almacen").textContent = totalGuardados > 0
    ? "Demostración: el registro se guardó solo en este navegador (registros guardados: " + totalGuardados + ")."
    : "Demostración: no fue posible guardar el registro en este navegador.";

  if (modalConfirmacion) {
    modalConfirmacion.show();
  }
}

function restaurarBoton() {
  btnEnviar.disabled = false;
  btnEnviar.textContent = "Enviar registro";
}

function enviarSimulado(datos) {
  btnEnviar.disabled = true;                       // evita envíos dobles
  const spinner = document.createElement("span");
  spinner.className = "spinner-border spinner-border-sm me-2";
  spinner.setAttribute("aria-hidden", "true");
  btnEnviar.replaceChildren(spinner, "Enviando...");

  setTimeout(function () {                         // simula el tiempo de respuesta del servidor
    const total = guardarRegistro(datos);
    formulario.reset();                            // limpia el formulario (dispara el evento "reset")
    restaurarBoton();
    mostrarAlerta("¡Registro enviado con éxito! Revisa el resumen en pantalla.", "success");
    mostrarConfirmacion(datos, total);
    intentosFallidos = 0;
  }, 900);
}


/* ---------------------------------------------------------
   5. EVENTOS DEL FORMULARIO
   --------------------------------------------------------- */
formulario.addEventListener("submit", function (evento) {
  evento.preventDefault();                         // detiene el envío real: aquí se simula
  limpiarAlerta();

  const errores = validarFormulario();
  if (errores.length > 0) {                        // estructura de control: if / else
    intentosFallidos++;
    mostrarAlerta("Revisa los " + errores.length + " campo(s) marcados en rojo antes de enviar.", "danger");
    errores[0].focus();                            // lleva el cursor al primer error
  } else {
    enviarSimulado(obtenerDatos());
  }
});

formulario.addEventListener("reset", function () {
  limpiarAlerta();
  formulario.querySelectorAll(".is-valid, .is-invalid").forEach(function (el) {
    el.classList.remove("is-valid", "is-invalid");
    el.removeAttribute("aria-invalid");
  });
  formulario.querySelectorAll(".invalid-feedback").forEach(function (el) {
    el.textContent = "";
  });
  document.getElementById("error-modalidad").hidden = true;
  document.getElementById("error-terminos").hidden = true;
  resaltarPrograma("");
  setTimeout(actualizarContador, 0);               // espera a que el navegador vacíe los campos
});

/* Validación en tiempo real: al salir del campo y, si ya tiene error, mientras se escribe */
camposTexto.forEach(function (campo) {
  const evento = campo.tagName === "SELECT" ? "change" : "blur";
  campo.addEventListener(evento, function () {
    marcarCampo(campo, validarCampo(campo));
  });
  campo.addEventListener("input", function () {
    if (campo.classList.contains("is-invalid")) {
      marcarCampo(campo, validarCampo(campo));
    }
  });
});

inputTelefono.addEventListener("input", function () {
  inputTelefono.value = inputTelefono.value.replace(/[^\d\s]/g, "");   // solo dígitos y espacios
});

formulario.querySelectorAll('input[name="modalidad"]').forEach(function (radio) {
  radio.addEventListener("change", validarModalidad);
});
document.getElementById("terminos").addEventListener("change", validarTerminos);


/* ---------------------------------------------------------
   6. CONTADOR DE CARACTERES DE LA CONSULTA
   --------------------------------------------------------- */
function actualizarContador() {
  const largo = textoConsulta.value.length;
  contadorTexto.textContent = largo;
  contadorTexto.parentElement.classList.toggle("contador--limite", largo >= MAX_CONSULTA * 0.9);
}
textoConsulta.addEventListener("input", actualizarContador);


/* ---------------------------------------------------------
   7. BOTONES "MÁS INFORMACIÓN" → eligen el programa en el formulario
   --------------------------------------------------------- */
function resaltarPrograma(nombre) {
  document.querySelectorAll("[data-programa]").forEach(function (boton) {
    const tarjeta = boton.closest(".programa");
    tarjeta.classList.toggle("programa--elegido", nombre !== "" && boton.dataset.programa === nombre);
  });
}

document.querySelectorAll("[data-programa]").forEach(function (boton) {
  boton.addEventListener("click", function () {
    const nombrePrograma = boton.dataset.programa;
    selectPrograma.value = nombrePrograma;
    marcarCampo(selectPrograma, "");
    resaltarPrograma(nombrePrograma);
    document.getElementById("registro").scrollIntoView();
    setTimeout(function () {
      selectPrograma.focus({ preventScroll: true });
    }, 600);
  });
});

selectPrograma.addEventListener("change", function () {
  resaltarPrograma(selectPrograma.value);
});


/* ---------------------------------------------------------
   8. DESPLAZAMIENTO: barra con sombra y botón "volver arriba"
   --------------------------------------------------------- */
window.addEventListener("scroll", function () {
  const posicion = window.scrollY;
  barra.classList.toggle("barra--scroll", posicion > 30);
  btnSubir.classList.toggle("visible", posicion > 500);
});

btnSubir.addEventListener("click", function () {
  window.scrollTo({ top: 0, behavior: "smooth" });
});


/* ---------------------------------------------------------
   9. INICIO: año actual en el pie de página
   --------------------------------------------------------- */
document.addEventListener("DOMContentLoaded", function () {
  document.getElementById("anio").textContent = new Date().getFullYear();
  actualizarContador();
});
