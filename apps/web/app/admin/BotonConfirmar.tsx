'use client';

/** Botón de envío que pide confirmación antes de una acción que no se puede deshacer. */
export function BotonConfirmar({ texto, confirmacion }: { texto: string; confirmacion: string }) {
  return (
    <button
      type="submit"
      className="peligro"
      onClick={(e) => {
        if (!window.confirm(confirmacion)) e.preventDefault();
      }}
    >
      {texto}
    </button>
  );
}
