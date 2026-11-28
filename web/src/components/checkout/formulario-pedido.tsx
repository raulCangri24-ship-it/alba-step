"use client";

import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { esquemaCheckout, type DatosCheckout } from "@/lib/esquemas";

const campo = "mt-2 w-full rounded-none border border-(--color-linea-fuerte) bg-white px-3 text-base text-(--color-tinta) outline-none focus:border-(--color-tinta) focus:ring-1 focus:ring-(--color-tinta) aria-invalid:border-(--color-peligro)";
const etiqueta = "text-xs font-normal uppercase tracking-[0.08em] text-(--color-gris-fuerte)";

export function FormularioPedido({
  bloqueado,
  onEnviar,
}: {
  bloqueado: boolean;
  onEnviar: (datos: DatosCheckout) => void;
}) {
  const {
    register,
    handleSubmit,
    watch,
    formState: { errors, isSubmitting },
  } = useForm<DatosCheckout>({
    resolver: zodResolver(esquemaCheckout),
    defaultValues: { nombre: "", celular: "", distrito: "", direccion: "", nota: "" },
  });

  return (
    <form onSubmit={handleSubmit(onEnviar)} className="space-y-5" noValidate>
      <div>
        <label htmlFor="nombre" className={etiqueta}>Nombre completo</label>
        <input
          id="nombre"
          autoComplete="name"
          required
          {...register("nombre")}
          aria-invalid={Boolean(errors.nombre)}
          aria-describedby={errors.nombre ? "nombre-error" : undefined}
          className={`${campo} h-12`}
        />
        <ErrorCampo id="nombre-error" mensaje={errors.nombre?.message} />
      </div>

      <div className="grid gap-5 sm:grid-cols-2">
        <div>
          <label htmlFor="celular" className={etiqueta}>Celular</label>
          <input
            id="celular"
            type="tel"
            inputMode="numeric"
            autoComplete="tel-national"
            required
            maxLength={9}
            {...register("celular")}
            aria-invalid={Boolean(errors.celular)}
            aria-describedby={errors.celular ? "celular-ayuda celular-error" : "celular-ayuda"}
            className={`${campo} cifra h-12`}
          />
          <p id="celular-ayuda" className="mt-1.5 text-xs text-(--color-gris-fuerte)">
            9 dígitos, empezando con 9.
          </p>
          <ErrorCampo id="celular-error" mensaje={errors.celular?.message} />
        </div>

        <div>
          <label htmlFor="distrito" className={etiqueta}>Distrito o ciudad</label>
          <input
            id="distrito"
            autoComplete="address-level2"
            required
            {...register("distrito")}
            aria-invalid={Boolean(errors.distrito)}
            aria-describedby={errors.distrito ? "distrito-error" : undefined}
            className={`${campo} h-12`}
          />
          <ErrorCampo id="distrito-error" mensaje={errors.distrito?.message} />
        </div>
      </div>

      <div>
        <label htmlFor="direccion" className={etiqueta}>Dirección o referencia (opcional)</label>
        <input
          id="direccion"
          autoComplete="street-address"
          {...register("direccion")}
          className={`${campo} h-12`}
        />
      </div>

      <div>
        <label htmlFor="nota" className={etiqueta}>Nota (opcional)</label>
        <textarea
          id="nota"
          rows={3}
          maxLength={200}
          {...register("nota")}
          aria-invalid={Boolean(errors.nota)}
          aria-describedby={errors.nota ? "nota-ayuda nota-error" : "nota-ayuda"}
          className={`${campo} min-h-28 resize-y py-3`}
        />
        <p id="nota-ayuda" className="cifra mt-1 text-right text-xs text-(--color-gris-fuerte)">
          {watch("nota")?.length ?? 0}/200 caracteres
        </p>
        <ErrorCampo id="nota-error" mensaje={errors.nota?.message} />
      </div>

      <button
        type="submit"
        disabled={bloqueado || isSubmitting}
        className="flex min-h-12 w-full items-center justify-center boton-primario bg-(--color-acento) px-5 py-3 text-center text-sm font-bold uppercase tracking-[0.06em] text-white hover:bg-(--color-acento-hover) focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-(--color-tinta) disabled:cursor-not-allowed disabled:bg-(--color-linea) disabled:text-(--color-gris-fuerte)"
      >
        {isSubmitting ? "Abriendo WhatsApp…" : "Enviar pedido por WhatsApp"}
      </button>
      <p className="text-sm leading-relaxed text-(--color-gris-fuerte)">
        Se abrirá WhatsApp con tus datos y el resumen. Envía el mensaje para coordinar tu pedido con Alba Step.
      </p>
    </form>
  );
}

function ErrorCampo({ id, mensaje }: { id: string; mensaje?: string }) {
  return mensaje ? (
    <p id={id} role="alert" className="mt-1.5 text-sm text-(--color-peligro)">{mensaje}</p>
  ) : null;
}
