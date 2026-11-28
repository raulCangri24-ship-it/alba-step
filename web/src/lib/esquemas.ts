import { z } from "zod";

export const esquemaCheckout = z.object({
  nombre: z.string().trim().min(1, "Escribe tu nombre completo."),
  celular: z
    .string()
    .trim()
    .regex(/^9\d{8}$/, "Escribe un celular de 9 dígitos que empiece con 9."),
  distrito: z.string().trim().min(1, "Escribe tu distrito o ciudad."),
  direccion: z.string().trim().optional(),
  nota: z.string().trim().max(200, "La nota puede tener hasta 200 caracteres.").optional(),
});

export type DatosCheckout = z.infer<typeof esquemaCheckout>;
