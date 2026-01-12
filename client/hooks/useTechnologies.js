// hooks/useTechnologies.js
import { useEffect, useState } from "react";
import API from "../src/services/api";

export function useTechnologies() {
  const [techs, setTechs] = useState([]);

  useEffect(() => {
    API.get("/technologies")
      .then(res => setTechs(res.data))
      .catch(() => setTechs([]));
  }, []);

  return techs;
}
