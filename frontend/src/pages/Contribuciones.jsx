// CU8 (contribuciones) y CU9 (incentivos).
import { useEffect, useState } from "react";
import api from "../api";

const VACIO = { titulo: "", fecha: "", descripcion: "", resultados: "", participantes: [] };
const TIPOS = ["Bono", "Día libre", "Reconocimiento público", "Premio", "Capacitación"];
const VACIO_INC = { persona: "", contribucion: "", tipo: "", fecha: "", motivo: "" };
const errorMsg = (err) => {
  const d = err.response?.data?.detail;
  return Array.isArray(d) ? d.map((x) => x.msg).join(", ") : d?.toString() || "Error";
};

export default function Contribuciones() {
  const [contribs, setContribs] = useState([]);
  const [incs, setIncs] = useState([]);
  const [emps, setEmps] = useState([]);
  const [f, setF] = useState(VACIO);
  const [editId, setEditId] = useState(null);
  const [msg, setMsg] = useState("");
  const canEdit = ["admin", "rrhh", "responsable_area"].includes(localStorage.getItem("rol"));
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  const load = () => { api.get("/contribuciones").then((r) => setContribs(r.data)); api.get("/incentivos").then((r) => setIncs(r.data)); };
  useEffect(() => { load(); api.get("/empleados", { params: { limit: 200 } }).then((r) => setEmps(r.data)); }, []);

  const toggle = (id) => setF({ ...f, participantes: f.participantes.includes(id) ? f.participantes.filter((x) => x !== id) : [...f.participantes, id] });
  const cancelar = () => { setF(VACIO); setEditId(null); setMsg(""); };

  function modificar(c) {
    setF({ titulo: c.titulo, fecha: c.fecha || "", descripcion: c.descripcion || "", resultados: c.resultados || "", participantes: c.participantes_ids || [] });
    setEditId(c.id_contribucion); setMsg("");
    window.scrollTo(0, 0);
  }

  async function guardar(e) {
    e.preventDefault(); setMsg("");
    const body = { titulo: f.titulo, fecha: f.fecha || null, descripcion: f.descripcion || null, resultados: f.resultados || null, participantes: f.participantes };
    try {
      if (editId) await api.put(`/contribuciones/${editId}`, body);
      else await api.post("/contribuciones", body);
      setF(VACIO); setEditId(null); setMsg("Guardado"); load();
    } catch (err) { setMsg(err.response?.data?.detail?.toString() || "Error"); }
  }

  const [fi, setFi] = useState(VACIO_INC);
  const [editInc, setEditInc] = useState(null);
  const [msgInc, setMsgInc] = useState("");
  const canInc = ["admin", "rrhh"].includes(localStorage.getItem("rol"));
  const setI = (k) => (e) => setFi({ ...fi, [k]: e.target.value });
  const contribsPersona = contribs.filter((c) =>
    (c.participantes_ids || []).includes(+fi.persona) || c.id_contribucion === +fi.contribucion);
  const tipos = fi.tipo && !TIPOS.includes(fi.tipo) ? [...TIPOS, fi.tipo] : TIPOS;
  const cancelarInc = () => { setFi(VACIO_INC); setEditInc(null); setMsgInc(""); };

  function modificarInc(i) {
    setFi({
      persona: String(i.empleados_id_empleado),
      contribucion: i.contribuciones_id_contribucion ? String(i.contribuciones_id_contribucion) : "",
      tipo: i.tipo, fecha: i.fecha || "", motivo: i.motivo || "",
    });
    setEditInc(i.id_incentivo); setMsgInc("");
    document.getElementById("form-incentivo")?.scrollIntoView({ behavior: "smooth" });
  }

  async function guardarInc(e) {
    e.preventDefault(); setMsgInc("");
    const body = {
      empleados_id_empleado: +fi.persona,
      contribuciones_id_contribucion: fi.contribucion ? +fi.contribucion : null,
      tipo: fi.tipo, motivo: fi.motivo || null, fecha: fi.fecha || null,
    };
    try {
      if (editInc) await api.put(`/incentivos/${editInc}`, body);
      else await api.post("/incentivos", body);
      setFi(VACIO_INC); setEditInc(null); setMsgInc("Guardado"); load();
    } catch (err) { setMsgInc(errorMsg(err)); }
  }

  return (
    <>
      <h2>Iniciativas y contribuciones</h2>
      {canEdit && (
        <form className="card form" onSubmit={guardar}>
          <div className="seccion" style={{ gridColumn: "1 / -1" }}>{editId ? "Modificar contribución" : "Nueva contribución"}</div>
          <div><label>Título</label><input value={f.titulo} onChange={set("titulo")} maxLength={120} required /></div>
          <div><label>Fecha</label><input type="date" value={f.fecha} onChange={set("fecha")} /></div>
          <div><label>Descripción</label><input value={f.descripcion} onChange={set("descripcion")} /></div>
          <div><label>Resultados</label><input value={f.resultados} onChange={set("resultados")} /></div>
          <div style={{ gridColumn: "1 / -1" }}><label>Participantes</label>
            <div className="checks">{emps.map((e) => <label key={e.id_empleado}>
              <input type="checkbox" checked={f.participantes.includes(e.id_empleado)} onChange={() => toggle(e.id_empleado)} />{e.apellido}, {e.nombre}</label>)}</div></div>
          <div className="acciones" style={{ gridColumn: "1 / -1", justifyContent: "flex-start", alignItems: "center" }}>
            <button>Guardar</button>
            {editId && <button type="button" className="sec" onClick={cancelar}>Cancelar</button>}
            {msg && <span className={msg === "Guardado" ? "ok" : "err"}>{msg}</span>}</div>
        </form>
      )}
      <div className="card"><table>
        <thead><tr><th>Título</th><th>Fecha</th><th>Participantes</th><th>Resultados</th>{canEdit && <th></th>}</tr></thead>
        <tbody>{contribs.map((c) => <tr key={c.id_contribucion}><td>{c.titulo}</td><td>{c.fecha}</td><td>{c.participantes}</td><td>{c.resultados}</td>
          {canEdit && <td><button className="sec" onClick={() => modificar(c)}>Modificar</button></td>}</tr>)}</tbody>
      </table></div>
            <h2>Incentivos otorgados</h2>
      {canInc && (
        <form id="form-incentivo" className="card form" onSubmit={guardarInc}>
          <div className="seccion" style={{ gridColumn: "1 / -1" }}>{editInc ? "Modificar incentivo" : "Nuevo incentivo"}</div>
          <div><label>Persona</label>
            <select value={fi.persona} onChange={(e) => setFi({ ...fi, persona: e.target.value, contribucion: "" })} required>
              <option value="">Seleccionar…</option>
              {emps.map((e) => <option key={e.id_empleado} value={e.id_empleado}>{e.apellido}, {e.nombre}</option>)}</select></div>
          <div><label>Contribución</label>
            <select value={fi.contribucion} onChange={setI("contribucion")} disabled={!fi.persona}>
              <option value="">Sin contribución asociada</option>
              {contribsPersona.map((c) => <option key={c.id_contribucion} value={c.id_contribucion}>{c.titulo}</option>)}</select></div>
          <div><label>Tipo de incentivo</label>
            <select value={fi.tipo} onChange={setI("tipo")} required>
              <option value="">Seleccionar…</option>
              {tipos.map((t) => <option key={t} value={t}>{t}</option>)}</select></div>
          <div><label>Fecha</label><input type="date" value={fi.fecha} onChange={setI("fecha")} /></div>
          <div style={{ gridColumn: "1 / -1" }}><label>Motivo</label><input value={fi.motivo} onChange={setI("motivo")} /></div>
          <div className="acciones" style={{ gridColumn: "1 / -1", justifyContent: "flex-start", alignItems: "center" }}>
            <button>Guardar</button>
            {editInc && <button type="button" className="sec" onClick={cancelarInc}>Cancelar</button>}
            {msgInc && <span className={msgInc === "Guardado" ? "ok" : "err"}>{msgInc}</span>}</div>
        </form>
      )}
      <div className="card"><table>
        <thead><tr><th>Persona</th><th>Tipo</th><th>Motivo</th><th>Contribución</th><th>Fecha</th>{canInc && <th></th>}</tr></thead>
        <tbody>{incs.map((i) => <tr key={i.id_incentivo}><td>{i.apellido}, {i.nombre}</td><td>{i.tipo}</td><td>{i.motivo}</td><td>{i.contribucion}</td><td>{i.fecha}</td>
          {canInc && <td><button className="sec" onClick={() => modificarInc(i)}>Modificar</button></td>}</tr>)}</tbody>
      </table></div>
    </>
  );
}
