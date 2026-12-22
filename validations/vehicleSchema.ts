import * as yup from "yup";
import { Vehicle } from "../types";
import { isZeroKmPlausible } from "../utils/formatters";
import { OFFER_BADGE_MAX_LENGTH } from "../utils/offer";

export const vehicleSchema: yup.Schema<Partial<Vehicle>> = yup.object({
  title: yup.string().optional().nullable(),

  type: yup
    .string()
    .oneOf(["carro", "moto"], "Tipo inválido")
    .required("Categoria é obrigatória"),

  brand_id: yup
    .string()
    .required("Marca/Fabricante é obrigatória")
    .test("not-empty", "Marca/Fabricante é obrigatória", (value) => {
      return value !== undefined && value !== null && value !== "";
    })
    .uuid("ID da marca inválido"),

  model_id: yup
    .string()
    .required("Modelo é obrigatório")
    .test("not-empty", "Modelo é obrigatório", (value) => {
      return value !== undefined && value !== null && value !== "";
    })
    .uuid("ID do modelo inválido"),

  brand: yup.string().optional().nullable(),

  model: yup.string().optional().nullable(),

  price: yup
    .number()
    .required("Preço é obrigatório")
    .transform((value, originalValue) => {
      if (originalValue === undefined || originalValue === null) {
        return undefined;
      }
      if (typeof originalValue === "string" && originalValue.trim() === "") {
        return undefined;
      }
      const num =
        typeof originalValue === "string"
          ? parseFloat(originalValue.replace(",", "."))
          : originalValue;
      return isNaN(num) ? undefined : num;
    })
    .test("required", "Preço é obrigatório", (value) => {
      return value !== undefined && value !== null && !isNaN(value);
    })
    .positive("Preço deve ser maior que zero")
    .min(1, "Preço mínimo é R$ 1,00")
    .max(99999999.99, "Preço máximo é R$ 99.999.999,99")
    .typeError("Preço deve ser um número válido"),

  year: yup
    .number()
    .required("Ano é obrigatório")
    .transform((value, originalValue) => {
      if (originalValue === undefined || originalValue === null) {
        return undefined;
      }
      if (typeof originalValue === "string" && originalValue.trim() === "") {
        return undefined;
      }
      const num =
        typeof originalValue === "string"
          ? parseInt(originalValue, 10)
          : originalValue;
      return isNaN(num) ? undefined : num;
    })
    .test("required", "Ano é obrigatório", (value) => {
      return value !== undefined && value !== null && !isNaN(value);
    })
    .integer("Ano deve ser um número inteiro")
    .min(1900, "Ano mínimo é 1900")
    .max(
      new Date().getFullYear() + 1,
      `Ano máximo é ${new Date().getFullYear() + 1}`
    )
    .typeError("Ano deve ser um número válido"),

  mileage: yup
    .number()
    .required("Quilometragem é obrigatória")
    .transform((value, originalValue) => {
      if (originalValue === undefined || originalValue === null) {
        return undefined;
      }
      if (typeof originalValue === "string" && originalValue.trim() === "") {
        return undefined;
      }
      const num =
        typeof originalValue === "string"
          ? parseInt(originalValue, 10)
          : originalValue;
      return isNaN(num) ? undefined : num;
    })
    .test("required", "Quilometragem é obrigatória", (value) => {
      return value !== undefined && value !== null && !isNaN(value);
    })
    .min(0, "Quilometragem não pode ser negativa")
    // Zero passava direto e ia pro site como "0 km" num carro de 1995: o
    // cadastro em branco virava promessa de veículo novo na vitrine.
    .test(
      "zero-km-apenas-em-veiculo-do-ano",
      "Quilometragem 0 só vale para veículo do ano. Informe a quilometragem real.",
      function (value) {
        if (value !== 0) return true;
        const year = this.parent?.year;
        return typeof year !== "number" || isZeroKmPlausible(year);
      },
    )
    .max(9999999, "Quilometragem máxima é 9.999.999 km")
    .integer("Quilometragem deve ser um número inteiro")
    .typeError("Quilometragem deve ser um número válido"),

  is_electric: yup.boolean().optional(),

  // Moto a combustão é o único caso em que a cilindrada é obrigatória. Moto
  // elétrica não tem cilindrada nenhuma, então exigir o campo impediria o
  // cadastro — era isso que travava a motinha elétrica.
  engine_displacement: yup
    .number()
    .nullable()
    .when(["type", "is_electric"], ([type, isElectric], schema) => {
      if (type === "moto" && !isElectric) {
        return schema
          .required("Cilindrada é obrigatória para motos")
          .integer("Cilindrada deve ser um número inteiro")
          .min(1, "Cilindrada deve ser maior que zero")
          .max(10000, "Cilindrada máxima é 10.000 cc")
          .typeError("Cilindrada deve ser um número válido");
      }
      return schema
        .nullable()
        .optional()
        .integer("Motorização deve ser um número válido")
        .min(1, "Motorização deve ser maior que zero")
        .max(10000, "Motorização máxima é 10,0 L")
        .typeError("Motorização deve ser um número válido");
    }),

  color: yup
    .string()
    .max(30, "Cor deve ter no máximo 30 caracteres")
    .nullable()
    .optional(),

  description: yup
    .string()
    .max(5000, "Descrição deve ter no máximo 5000 caracteres")
    .nullable()
    .optional(),

  images: yup
    .array()
    .of(yup.string().url("Imagem deve ser uma URL válida"))
    .required("Imagens são obrigatórias")
    .min(1, "Adicione pelo menos uma imagem")
    .max(10, "Máximo de 10 imagens"),

  plate_end: yup
    .string()
    .max(7, "Placa deve ter no máximo 7 caracteres")
    .nullable()
    .optional(),

  status: yup
    .string()
    .oneOf(["available", "sold", "reserved"], "Status inválido")
    .required("Status é obrigatório"),

  offer_active: yup.boolean().optional(),

  // O "de" é digitado à mão, então nada impediria um valor menor que o preço
  // de venda — riscar esse número anunciaria um aumento como desconto.
  offer_previous_price: yup
    .number()
    .nullable()
    .transform((value, originalValue) => {
      if (originalValue === undefined || originalValue === null) return null;
      if (typeof originalValue === "string" && originalValue.trim() === "") {
        return null;
      }
      const num =
        typeof originalValue === "string"
          ? parseFloat(originalValue.replace(",", "."))
          : originalValue;
      return Number.isNaN(num) ? null : num;
    })
    .when("offer_active", ([offerActive], schema) =>
      offerActive
        ? schema
            .required("Informe o valor antigo da oferta")
            .positive("Valor antigo deve ser maior que zero")
            .max(99999999.99, "Valor antigo máximo é R$ 99.999.999,99")
            .test(
              "maior-que-o-preco",
              "O valor antigo precisa ser maior que o preço de venda",
              function (value) {
                if (value === undefined || value === null) return true;
                const price = this.parent?.price;
                return typeof price !== "number" || value > price;
              },
            )
        : schema.optional(),
    )
    .typeError("Valor antigo deve ser um número válido"),

  offer_badge_text: yup
    .string()
    .trim()
    .max(
      OFFER_BADGE_MAX_LENGTH,
      `Texto da oferta deve ter no máximo ${OFFER_BADGE_MAX_LENGTH} caracteres`,
    )
    .nullable()
    .optional(),
});

// Função helper para validar veículo
export const validateVehicle = async (
  data: Partial<Vehicle>
): Promise<{ isValid: boolean; errors: Record<string, string> }> => {
  try {
    await vehicleSchema.validate(data, { abortEarly: false });
    return { isValid: true, errors: {} };
  } catch (error) {
    if (error instanceof yup.ValidationError) {
      const errors: Record<string, string> = {};
      error.inner.forEach((err) => {
        if (err.path) {
          errors[err.path] = err.message;
        }
      });
      return { isValid: false, errors };
    }
    return { isValid: false, errors: { general: "Erro de validação" } };
  }
};

// Função para obter mensagens de erro formatadas
export const getValidationErrors = (errors: Record<string, string>): string => {
  const errorMessages = Object.values(errors);
  return errorMessages.join("\n");
};
