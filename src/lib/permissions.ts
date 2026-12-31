// Permisos que presidencia puede dar a cada miembro de la junta (los que ya se usan en la app)
export const BOARD_PERMISSIONS = [
  { id: "avisos", label: "Enviar avisos a todo el club" },
  { id: "eventos", label: "Crear eventos y carreras" },
  { id: "entrenos", label: "Generar los entrenos del calendario" },
] as const;
