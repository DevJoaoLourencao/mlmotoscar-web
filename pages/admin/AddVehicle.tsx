import {
  AlertTriangle,
  ArrowLeft,
} from "lucide-react";
import React, { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import {
  AdminPageContainer,
  AdminPageHeader,
} from "../../components/AdminPageComponents";
import ImageUpload from "../../components/ImageUpload";
import { Button, Card, CardContent, Input, Label } from "../../components/ui/core";
import { Combobox } from "../../components/ui/combobox";
import { COLOR_OPTIONS } from "../../constants/colors";
import {
  formatCurrencyDisplay,
  formatIntegerDisplay,
  parseCurrencyInput,
  parseIntegerInput,
} from "../../utils/formatters";
import {
  DEFAULT_OFFER_BADGE_TEXT,
  OFFER_BADGE_MAX_LENGTH,
} from "../../utils/offer";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "../../components/ui/select";
import { Textarea } from "../../components/ui/textarea";
import { getBrands, getModels } from "../../services/brandService";
import {
  createVehicle,
  getVehicleForAdmin,
  updateVehicle,
} from "../../services/vehicleService";
import { Brand, Model, Vehicle } from "../../types";
import { validateVehicle } from "../../validations/vehicleSchema";

// Múltiplos de 50 cobrem quase tudo, menos as cilindradas quebradas que
// existem de fato no mercado — 125 é a mais vendida delas.
const EXTRA_ENGINE_DISPLACEMENTS = [125, 160];
const COMMON_ENGINE_DISPLACEMENTS = [
  ...Array.from({ length: 26 }, (_, index) => (index + 1) * 50),
  ...EXTRA_ENGINE_DISPLACEMENTS,
].sort((a, b) => a - b);
const COMMON_CAR_ENGINE_DISPLACEMENTS = [
  1.0, 1.2, 1.3, 1.4, 1.5, 1.6, 1.8, 2.0, 2.2, 2.3, 2.4, 2.5, 2.7, 2.8,
  3.0, 3.2, 3.5, 4.0, 5.0, 6.2,
];

export default function AddVehicle() {
  const navigate = useNavigate();
  const { id } = useParams<{ id?: string }>();
  const isEditing = !!id;

  const [loading, setLoading] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isUploadingImages, setIsUploadingImages] = useState(false);
  const [formData, setFormData] = useState<Partial<Vehicle>>({
    type: "moto",
    brand_id: "",
    model_id: "",
    brand: "",
    model: "",
    price: 0,
    purchase_price: 0,
    year: new Date().getFullYear(),
    mileage: 0,
    engine_displacement: null,
    is_electric: false,
    color: "",
    description: "",
    images: [],
    plate_end: "",
    status: "available",
    offer_active: false,
    offer_previous_price: null,
    offer_badge_text: "",
  });
  const [engineDisplacementSelection, setEngineDisplacementSelection] =
    useState("");
  const [carEngineLitersInput, setCarEngineLitersInput] = useState("");
  const [validationErrors, setValidationErrors] = useState<
    Record<string, string>
  >({});

  // Brands and Models State
  const [brands, setBrands] = useState<Brand[]>([]);
  const [models, setModels] = useState<Model[]>([]);
  const [loadingBrands, setLoadingBrands] = useState(false);
  const [loadingModels, setLoadingModels] = useState(false);

  // Carregar dados do veículo se estiver editando
  useEffect(() => {
    if (isEditing && id) {
      loadVehicleData(id);
    } else {
      loadBrands();
    }
  }, [id, isEditing]);

  // Recarregar marcas quando o tipo mudar
  useEffect(() => {
    if (formData.type) {
      loadBrands();
    }
  }, [formData.type]);

  const loadVehicleData = async (vehicleId: string) => {
    setLoading(true);
    try {
      const vehicle = await getVehicleForAdmin(vehicleId);
      if (vehicle) {
        const engineDisplacement = vehicle.engine_displacement;
        const matchingDisplacement =
          vehicle.type === "moto"
            ? COMMON_ENGINE_DISPLACEMENTS.find(
                (value) => value === engineDisplacement,
              )
            : COMMON_CAR_ENGINE_DISPLACEMENTS.find(
                (value) => Math.round(value * 1000) === engineDisplacement,
              );
        setEngineDisplacementSelection(
          engineDisplacement == null
            ? ""
            : vehicle.type === "moto"
              ? matchingDisplacement?.toString() ?? "custom"
              : matchingDisplacement?.toFixed(1) ?? "custom",
        );
        setCarEngineLitersInput(
          engineDisplacement == null
            ? ""
            : (engineDisplacement / 1000).toFixed(1),
        );
        setFormData({
          type: vehicle.type,
          brand_id: vehicle.brand_id || "",
          model_id: vehicle.model_id || "",
          brand: vehicle.brand || "",
          model: vehicle.model || "",
          price: vehicle.price,
          purchase_price: vehicle.purchase_price ?? 0,
          year: vehicle.year,
          mileage: vehicle.mileage,
          engine_displacement: vehicle.engine_displacement ?? null,
          is_electric: vehicle.is_electric ?? false,
          color: vehicle.color || "",
          description: vehicle.description,
          images: vehicle.images || [],
          plate_end: vehicle.plate_end || "",
          status: vehicle.status,
          offer_active: vehicle.offer_active ?? false,
          offer_previous_price: vehicle.offer_previous_price ?? null,
          offer_badge_text: vehicle.offer_badge_text || "",
        });

        // Carregar marcas baseado no tipo do veículo
        setLoadingBrands(true);
        try {
          const brandsData = await getBrands(vehicle.type as "carro" | "moto");
          setBrands(brandsData);
        } catch (error) {
          console.error("Erro ao carregar marcas:", error);
        } finally {
          setLoadingBrands(false);
        }

        // Se tiver brand_id, carregar modelos
        if (vehicle.brand_id) {
          await loadModels(vehicle.brand_id, vehicle.type as "carro" | "moto");
        }
      }
    } catch (error) {
      console.error("Erro ao carregar veículo:", error);
      alert("Erro ao carregar dados do veículo.");
      navigate("/admin/estoque");
    } finally {
      setLoading(false);
    }
  };

  // Carregar marcas baseado no tipo
  const loadBrands = async () => {
    if (!formData.type) return;
    setLoadingBrands(true);
    try {
      const data = await getBrands(formData.type as "carro" | "moto");
      setBrands(data);
    } catch (error) {
      console.error("Erro ao carregar marcas:", error);
    } finally {
      setLoadingBrands(false);
    }
  };

  // Carregar modelos quando marca for selecionada
  const loadModels = async (
    brandId: string,
    vehicleType?: "carro" | "moto",
  ) => {
    if (!brandId) {
      setModels([]);
      return;
    }
    setLoadingModels(true);
    try {
      const type = vehicleType || formData.type;
      const data = await getModels(brandId, type as "carro" | "moto");
      setModels(data);
    } catch (error) {
      console.error("Erro ao carregar modelos:", error);
    } finally {
      setLoadingModels(false);
    }
  };

  // Gerar título automaticamente
  const generateTitle = (
    brand: string,
    model: string,
    year: number,
  ): string => {
    return `${brand} ${model} ${year}`.trim();
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (loading || isSubmitting || isUploadingImages) return;

    setIsSubmitting(true);
    setValidationErrors({});

    try {
      const dataToValidate = {
        ...formData,
        brand_id:
          formData.brand_id && formData.brand_id.trim() !== ""
            ? formData.brand_id
            : undefined,
        model_id:
          formData.model_id && formData.model_id.trim() !== ""
            ? formData.model_id
            : undefined,
        price:
          formData.price && formData.price > 0 ? formData.price : undefined,
        year: formData.year && formData.year > 0 ? formData.year : undefined,
        mileage:
          formData.mileage !== undefined && formData.mileage >= 0
            ? formData.mileage
            : undefined,
        images:
          formData.images && formData.images.length > 0 ? formData.images : [],
        status: "available" as const,
      };

      const { isValid, errors } = await validateVehicle(dataToValidate);

      if (!isValid) {
        setValidationErrors(errors);
        window.scrollTo({ top: 0, behavior: "smooth" });
        return;
      }

      const titleToSave = generateTitle(
        formData.brand || "",
        formData.model || "",
        formData.year || new Date().getFullYear(),
      );

      const offerActive = Boolean(formData.offer_active);
      const badgeText = formData.offer_badge_text?.trim();

      const vehicleData = {
        ...formData,
        title: titleToSave,
        status: isEditing ? formData.status : "available",
        // Oferta desligada não guarda resíduo no banco: senão a próxima vez que
        // alguém marcasse a caixa, a promoção antiga reapareceria sozinha.
        offer_active: offerActive,
        offer_previous_price: offerActive
          ? (formData.offer_previous_price ?? null)
          : null,
        offer_badge_text: offerActive && badgeText ? badgeText : null,
      };

      if (isEditing && id) {
        await updateVehicle(id, vehicleData);
      } else {
        await createVehicle(vehicleData as any);
      }

      navigate("/admin/estoque");
    } catch (error) {
      console.error("Erro ao salvar veículo:", error);
      alert("Erro ao salvar veículo. Tente novamente.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleInputChange = async (
    e: React.ChangeEvent<
      HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement
    >,
  ) => {
    const { name, value } = e.target;

    // Limpar erro do campo quando o usuário começar a digitar
    if (validationErrors[name]) {
      const newErrors = { ...validationErrors };
      delete newErrors[name];
      setValidationErrors(newErrors);
    }

    // Se o tipo mudar, recarregar marcas
    if (name === "type") {
      if (validationErrors.engine_displacement) {
        const newErrors = { ...validationErrors };
        delete newErrors.engine_displacement;
        setValidationErrors(newErrors);
      }

      setEngineDisplacementSelection("");
      setCarEngineLitersInput("");

      setFormData((prev) => ({
        ...prev,
        type: value as Vehicle["type"],
        is_electric: false,
        engine_displacement: null,
        brand_id: "",
        model_id: "",
        brand: "",
        model: "",
      }));
      setModels([]);
      await loadBrands();
      return;
    }

    setFormData((prev) => {
      const updatedData = {
        ...prev,
        [name]:
          name === "price" ||
          name === "year" ||
          name === "mileage" ||
          name === "engine_displacement"
            ? value === ""
              ? undefined
              : Number(value)
            : value,
      };

      return updatedData;
    });
  };

  const handleEngineDisplacementChange = (value: string) => {
    setEngineDisplacementSelection(value);

    if (formData.type === "carro") {
      if (value !== "custom") {
        const liters = Number(value);
        setCarEngineLitersInput(liters.toFixed(1));
        setFormData((prev) => ({
          ...prev,
          engine_displacement: Math.round(liters * 1000),
        }));
      }
    } else {
      setFormData((prev) => ({
        ...prev,
        engine_displacement: value === "custom" ? undefined : Number(value),
      }));
    }

    clearEngineDisplacementError();
  };

  /**
   * Marca o veículo como elétrico.
   *
   * Motinha elétrica não tem cilindrada nem placa, então os dois campos são
   * limpos e desabilitados — deixá-los editáveis só convidava a inventar um
   * valor para o formulário aceitar.
   */
  const handleElectricToggle = (checked: boolean) => {
    setFormData((prev) => ({
      ...prev,
      is_electric: checked,
      ...(checked ? { engine_displacement: null, plate_end: "" } : {}),
    }));

    if (checked) {
      setEngineDisplacementSelection("");
      setCarEngineLitersInput("");
    }

    clearEngineDisplacementError();
  };

  const clearEngineDisplacementError = () => {
    if (validationErrors.engine_displacement) {
      const newErrors = { ...validationErrors };
      delete newErrors.engine_displacement;
      setValidationErrors(newErrors);
    }
  };

  const handleCarEngineLitersChange = (value: string) => {
    setCarEngineLitersInput(value);
    const liters = value.trim() === "" ? undefined : Number(value);
    setFormData((prev) => ({
      ...prev,
      engine_displacement:
        liters === undefined || !Number.isFinite(liters)
          ? null
          : Math.round(liters * 1000),
    }));

    clearEngineDisplacementError();
  };

  // Handler específico para preço com máscara
  const handlePriceChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const inputValue = e.target.value;
    const numericValue = parseCurrencyInput(inputValue);

    setFormData((prev) => ({
      ...prev,
      price: numericValue,
    }));

    if (validationErrors.price) {
      const newErrors = { ...validationErrors };
      delete newErrors.price;
      setValidationErrors(newErrors);
    }
  };

  // Campo mascarado, igual ao do preço. Com `type="number"` o navegador
  // devolvia "44.000" e `Number()` lia 44, truncando a quilometragem de quem
  // digita o ponto de milhar.
  const handleMileageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setFormData((prev) => ({
      ...prev,
      mileage: parseIntegerInput(e.target.value),
    }));

    if (validationErrors.mileage) {
      const newErrors = { ...validationErrors };
      delete newErrors.mileage;
      setValidationErrors(newErrors);
    }
  };

  // Cilindrada de moto é inteiro, e sofria do mesmo truncamento da
  // quilometragem: "1.000" cc virava 1 cc ao passar por `Number()`.
  const handleMotoEngineDisplacementChange = (value: string) => {
    setFormData((prev) => ({
      ...prev,
      engine_displacement: parseIntegerInput(value) ?? null,
    }));

    if (validationErrors.engine_displacement) {
      const newErrors = { ...validationErrors };
      delete newErrors.engine_displacement;
      setValidationErrors(newErrors);
    }
  };

  const handlePurchasePriceChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const numericValue = parseCurrencyInput(e.target.value);
    setFormData((prev) => ({ ...prev, purchase_price: numericValue }));
  };

  const clearOfferErrors = () => {
    setValidationErrors((prev) => {
      if (!prev.offer_previous_price && !prev.offer_badge_text) return prev;
      const next = { ...prev };
      delete next.offer_previous_price;
      delete next.offer_badge_text;
      return next;
    });
  };

  // Desligar a oferta limpa os campos: deixar um valor antigo guardado faria a
  // promoção antiga voltar sozinha na próxima vez que a loja marcasse a caixa.
  const handleOfferActiveChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const active = e.target.checked;
    setFormData((prev) => ({
      ...prev,
      offer_active: active,
      offer_previous_price: active ? prev.offer_previous_price : null,
      offer_badge_text: active ? prev.offer_badge_text : "",
    }));
    clearOfferErrors();
  };

  const handleOfferPreviousPriceChange = (
    e: React.ChangeEvent<HTMLInputElement>,
  ) => {
    const numericValue = parseCurrencyInput(e.target.value);
    setFormData((prev) => ({
      ...prev,
      offer_previous_price: numericValue > 0 ? numericValue : null,
    }));
    clearOfferErrors();
  };

  const handleOfferBadgeTextChange = (
    e: React.ChangeEvent<HTMLInputElement>,
  ) => {
    const { value } = e.target;
    setFormData((prev) => ({ ...prev, offer_badge_text: value }));
    clearOfferErrors();
  };

  return (
    <AdminPageContainer>
      <AdminPageHeader
        title={isEditing ? "Editar Veículo" : "Adicionar Veículo"}
        description={
          isEditing
            ? "Atualize os detalhes do veículo abaixo."
            : "Preencha os detalhes do veículo abaixo."
        }
        actions={
          <Button
            variant="outline"
            onClick={() => navigate("/admin/estoque")}
            disabled={isSubmitting || isUploadingImages}
            className="gap-2"
          >
            <ArrowLeft className="h-4 w-4" /> Voltar
          </Button>
        }
      />

      <Card className="bg-card border-border shadow-sm">
        <CardContent className="p-6">
          <form
            onSubmit={handleSubmit}
            aria-busy={loading || isSubmitting || isUploadingImages}
          >
            <fieldset
              disabled={loading || isSubmitting || isUploadingImages}
              className="min-w-0 space-y-6 border-0 p-0"
            >
              {/* Erros de Validação */}
              {Object.keys(validationErrors).length > 0 && (
                <div className="p-4 rounded-md bg-red-500/10 dark:bg-red-500/20 border border-red-500/30 dark:border-red-500/40">
                  <div className="flex items-start gap-2">
                    <AlertTriangle className="h-5 w-5 text-red-600 dark:text-red-400 mt-0.5" />
                    <div className="flex-1">
                      <h3 className="text-sm font-semibold text-red-700 dark:text-red-400 mb-2">
                        Corrija os seguintes erros:
                      </h3>
                      <ul className="text-sm text-red-600 dark:text-red-300 list-disc list-inside space-y-1">
                        {Object.entries(validationErrors).map(
                          ([field, error]) => (
                            <li key={field}>{error}</li>
                          ),
                        )}
                      </ul>
                    </div>
                  </div>
                </div>
              )}

              {/* Imagens - Primeira posição */}
              <div className="space-y-2">
                <Label className="text-foreground">
                  Imagens do Veículo (Máximo 10) *
                </Label>
                <ImageUpload
                  images={formData.images || []}
                  onChange={(newImages) => {
                    setFormData((prev) => ({ ...prev, images: newImages }));
                  }}
                  disabled={loading || isSubmitting || isUploadingImages}
                  vehicleId={id}
                  onBusyChange={setIsUploadingImages}
                />
                {validationErrors.images && (
                  <p className="text-sm text-red-600 dark:text-red-400">
                    {validationErrors.images}
                  </p>
                )}
              </div>

              {/* Categoria */}
              <div className="space-y-2">
                <Label className="text-foreground">Categoria *</Label>
                <Select
                  name="type"
                  value={formData.type}
                  onValueChange={(value) =>
                    handleInputChange({
                      target: { name: "type", value },
                    } as React.ChangeEvent<HTMLSelectElement>)
                  }
                  required
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Selecione a categoria" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="carro">Carro</SelectItem>
                    <SelectItem value="moto">Moto</SelectItem>
                  </SelectContent>
                </Select>
                {validationErrors.type && (
                  <p className="text-sm text-red-600 dark:text-red-400">
                    {validationErrors.type}
                  </p>
                )}

                {formData.type === "moto" && (
                  <div className="flex items-start gap-2 pt-1">
                    <input
                      type="checkbox"
                      id="is_electric"
                      checked={!!formData.is_electric}
                      onChange={(e) => handleElectricToggle(e.target.checked)}
                      className="mt-0.5 rounded border-input text-primary focus:ring-primary"
                    />
                    <Label
                      htmlFor="is_electric"
                      className="text-foreground font-normal leading-tight"
                    >
                      Elétrica
                      <span className="ml-2 text-xs text-muted-foreground">
                        (sem cilindrada e sem placa)
                      </span>
                    </Label>
                  </div>
                )}
              </div>

              {/* Marca e Modelo - Combobox com busca */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label className="text-foreground">Marca/Fabricante *</Label>
                  <Combobox
                    options={brands.map((brand) => ({
                      value: brand.id,
                      label: brand.name,
                    }))}
                    value={formData.brand_id || ""}
                    onValueChange={(value) => {
                      const selectedBrand = brands.find((b) => b.id === value);
                      setFormData((prev) => ({
                        ...prev,
                        brand_id: value,
                        brand: selectedBrand?.name || "",
                        model_id: "",
                        model: "",
                      }));
                      setModels([]);
                      if (value) {
                        loadModels(value, formData.type as "carro" | "moto");
                      }
                      if (validationErrors.brand_id || validationErrors.brand) {
                        const newErrors = { ...validationErrors };
                        delete newErrors.brand_id;
                        delete newErrors.brand;
                        setValidationErrors(newErrors);
                      }
                    }}
                    placeholder={
                      loadingBrands ? "Carregando..." : "Selecione a marca"
                    }
                    searchPlaceholder="Buscar marca..."
                    disabled={loadingBrands}
                    error={
                      !!(validationErrors.brand_id || validationErrors.brand)
                    }
                  />
                  {(validationErrors.brand_id || validationErrors.brand) && (
                    <p className="text-sm text-red-600 dark:text-red-400">
                      {validationErrors.brand_id || validationErrors.brand}
                    </p>
                  )}
                </div>
                <div className="space-y-2">
                  <Label className="text-foreground">Modelo *</Label>
                  <Combobox
                    options={models.map((model) => ({
                      value: model.id,
                      label: model.name,
                    }))}
                    value={formData.model_id || ""}
                    onValueChange={(value) => {
                      const selectedModel = models.find((m) => m.id === value);
                      setFormData((prev) => ({
                        ...prev,
                        model_id: value,
                        model: selectedModel?.name || "",
                      }));
                      if (validationErrors.model_id || validationErrors.model) {
                        const newErrors = { ...validationErrors };
                        delete newErrors.model_id;
                        delete newErrors.model;
                        setValidationErrors(newErrors);
                      }
                    }}
                    placeholder={
                      !formData.brand_id
                        ? "Selecione a marca primeiro"
                        : loadingModels
                          ? "Carregando..."
                          : "Selecione o modelo"
                    }
                    searchPlaceholder="Buscar modelo..."
                    disabled={!formData.brand_id || loadingModels}
                    error={
                      !!(validationErrors.model_id || validationErrors.model)
                    }
                  />
                  {(validationErrors.model_id || validationErrors.model) && (
                    <p className="text-sm text-red-600 dark:text-red-400">
                      {validationErrors.model_id || validationErrors.model}
                    </p>
                  )}
                </div>
              </div>

              {/* Ano e Quilometragem */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="space-y-2">
                  <Label className="text-foreground">Ano *</Label>
                  <Select
                    value={formData.year?.toString()}
                    onValueChange={(value) =>
                      handleInputChange({
                        target: { name: "year", value },
                      } as React.ChangeEvent<HTMLSelectElement>)
                    }
                    required
                  >
                    <SelectTrigger
                      className={
                        validationErrors.year
                          ? "bg-background border-red-500 dark:border-red-400 text-foreground"
                          : "bg-background border-input text-foreground"
                      }
                    >
                      <SelectValue placeholder="Selecione o ano" />
                    </SelectTrigger>
                    <SelectContent className="max-h-[300px]">
                      {Array.from(
                        { length: new Date().getFullYear() + 1 - 1980 + 1 },
                        (_, i) => new Date().getFullYear() + 1 - i,
                      ).map((year) => (
                        <SelectItem key={year} value={year.toString()}>
                          {year}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  {validationErrors.year && (
                    <p className="text-sm text-red-600 dark:text-red-400">
                      {validationErrors.year}
                    </p>
                  )}
                </div>
                <div className="space-y-2">
                  <Label className="text-foreground">Quilometragem (km) *</Label>
                  <Input
                    type="text"
                    inputMode="numeric"
                    name="mileage"
                    value={formatIntegerDisplay(formData.mileage)}
                    onChange={handleMileageChange}
                    required
                    placeholder="0"
                    className={
                      validationErrors.mileage
                        ? "bg-background border-red-500 dark:border-red-400 text-foreground"
                        : "bg-background border-input text-foreground"
                    }
                  />
                  {validationErrors.mileage && (
                    <p className="text-sm text-red-600 dark:text-red-400">
                      {validationErrors.mileage}
                    </p>
                  )}
                </div>
                <div className="space-y-2">
                  <Label className="text-foreground">
                    {formData.type === "moto"
                      ? formData.is_electric
                        ? "Cilindrada (cc)"
                        : "Cilindrada (cc) *"
                      : "Motor (L)"}
                  </Label>
                  {formData.is_electric ? (
                    <Input
                      value="Não se aplica"
                      disabled
                      readOnly
                      className="bg-muted border-input text-muted-foreground"
                    />
                  ) : (
                    <>
                  <Select
                    value={engineDisplacementSelection}
                    onValueChange={handleEngineDisplacementChange}
                    required={formData.type === "moto"}
                  >
                    <SelectTrigger
                      className={
                        validationErrors.engine_displacement
                          ? "bg-background border-red-500 dark:border-red-400 text-foreground"
                          : "bg-background border-input text-foreground"
                      }
                    >
                      <SelectValue
                        placeholder={
                          formData.type === "moto"
                            ? "Selecione a cilindrada"
                            : "Selecione a motorização"
                        }
                      />
                    </SelectTrigger>
                    <SelectContent className="max-h-[300px]">
                      {formData.type === "moto"
                        ? COMMON_ENGINE_DISPLACEMENTS.map((displacement) => (
                            <SelectItem
                              key={displacement}
                              value={String(displacement)}
                            >
                              {new Intl.NumberFormat("pt-BR").format(
                                displacement,
                              )}{" "}
                              cc
                            </SelectItem>
                          ))
                        : COMMON_CAR_ENGINE_DISPLACEMENTS.map((displacement) => (
                            <SelectItem
                              key={displacement}
                              value={displacement.toFixed(1)}
                            >
                              {displacement.toFixed(1)}
                            </SelectItem>
                          ))}
                      <SelectItem value="custom">
                        {formData.type === "moto"
                          ? "Outra cilindrada"
                          : "Outro motor"}
                      </SelectItem>
                    </SelectContent>
                  </Select>
                  {engineDisplacementSelection === "custom" && (
                    <Input
                      type="number"
                      name="engine_displacement"
                      value={
                        formData.type === "moto"
                          ? formData.engine_displacement == null
                            ? ""
                            : formData.engine_displacement
                          : carEngineLitersInput
                      }
                      onChange={(event) =>
                        formData.type === "moto"
                          ? handleMotoEngineDisplacementChange(event.target.value)
                          : handleCarEngineLitersChange(event.target.value)
                      }
                      required={formData.type === "moto"}
                      min={formData.type === "moto" ? "1" : "0.1"}
                      max={formData.type === "moto" ? "10000" : "10"}
                      step={formData.type === "moto" ? "1" : "0.1"}
                      placeholder={
                        formData.type === "moto"
                          ? "Informe a cilindrada em cc"
                          : "Ex.: 1.0"
                      }
                      className={
                        validationErrors.engine_displacement
                          ? "bg-background border-red-500 dark:border-red-400 text-foreground"
                          : "bg-background border-input text-foreground"
                      }
                    />
                  )}
                    </>
                  )}
                  {validationErrors.engine_displacement && (
                    <p className="text-sm text-red-600 dark:text-red-400">
                      {validationErrors.engine_displacement}
                    </p>
                  )}
                </div>
              </div>

              {/* Cor e Placa */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label className="text-foreground">Cor</Label>
                  <Combobox
                    options={COLOR_OPTIONS}
                    value={formData.color || ""}
                    onValueChange={(value) => {
                      setFormData((prev) => ({ ...prev, color: value }));
                    }}
                    placeholder="Selecione a cor"
                    searchPlaceholder="Buscar cor..."
                  />
                </div>
                <div className="space-y-2">
                  <Label className="text-foreground">Placa</Label>
                  <Input
                    name="plate_end"
                    value={formData.is_electric ? "" : formData.plate_end}
                    onChange={(e) => {
                      const value = e.target.value
                        .replace(/[^a-zA-Z0-9]/g, "")
                        .toUpperCase();
                      setFormData((prev) => ({ ...prev, plate_end: value }));
                    }}
                    placeholder={
                      formData.is_electric ? "Não se aplica" : "Ex: ABC1234"
                    }
                    maxLength={7}
                    disabled={formData.is_electric}
                    className={
                      formData.is_electric
                        ? "bg-muted border-input text-muted-foreground"
                        : "bg-background border-input text-foreground uppercase"
                    }
                  />
                </div>
              </div>

              {/* Valores */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label className="text-foreground">Preço de Venda (R$) *</Label>
                  <Input
                    type="text"
                    name="price"
                    value={formatCurrencyDisplay(formData.price)}
                    onChange={handlePriceChange}
                    placeholder="R$ 0,00"
                    required
                    className={
                      validationErrors.price
                        ? "bg-background border-red-500 dark:border-red-400 text-foreground"
                        : "bg-background border-input text-foreground"
                    }
                  />
                  {validationErrors.price && (
                    <p className="text-sm text-red-600 dark:text-red-400">
                      {validationErrors.price}
                    </p>
                  )}
                </div>
                <div className="space-y-2">
                  <Label className="text-foreground">
                    Custo de Aquisição (R$)
                    <span className="ml-2 text-xs font-normal text-muted-foreground">(uso interno)</span>
                  </Label>
                  <Input
                    type="text"
                    name="purchase_price"
                    value={formatCurrencyDisplay(formData.purchase_price)}
                    onChange={handlePurchasePriceChange}
                    placeholder="R$ 0,00"
                    className="bg-background border-input text-foreground"
                  />
                  {formData.price && formData.purchase_price && formData.price > 0 && formData.purchase_price > 0 && (
                    <p className="text-xs text-green-600 dark:text-green-400">
                      Margem bruta:{" "}
                      <strong>
                        {new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(formData.price - formData.purchase_price)}
                      </strong>
                    </p>
                  )}
                </div>
              </div>

              {/* Oferta */}
              <div className="space-y-4 rounded-lg border border-border bg-muted/30 p-4">
                <label className="flex items-start gap-3 cursor-pointer">
                  <input
                    type="checkbox"
                    name="offer_active"
                    checked={Boolean(formData.offer_active)}
                    onChange={handleOfferActiveChange}
                    className="mt-1 h-4 w-4 shrink-0 rounded border-input accent-primary"
                  />
                  <span>
                    <span className="block text-sm font-semibold text-foreground">
                      Lançar oferta neste veículo
                    </span>
                    <span className="block text-xs text-muted-foreground">
                      Ganha prioridade na listagem, selo no canto da foto, borda
                      destacada e o valor antigo riscado.
                    </span>
                  </span>
                </label>

                {formData.offer_active && (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label className="text-foreground">
                        Valor Antigo (R$) *
                        <span className="ml-2 text-xs font-normal text-muted-foreground">
                          (riscado no card)
                        </span>
                      </Label>
                      <Input
                        type="text"
                        name="offer_previous_price"
                        value={formatCurrencyDisplay(
                          formData.offer_previous_price ?? undefined,
                        )}
                        onChange={handleOfferPreviousPriceChange}
                        placeholder="R$ 0,00"
                        className={
                          validationErrors.offer_previous_price
                            ? "bg-background border-red-500 dark:border-red-400 text-foreground"
                            : "bg-background border-input text-foreground"
                        }
                      />
                      {validationErrors.offer_previous_price ? (
                        <p className="text-sm text-red-600 dark:text-red-400">
                          {validationErrors.offer_previous_price}
                        </p>
                      ) : (
                        <p className="text-xs text-muted-foreground">
                          Precisa ser maior que o preço de venda. O cliente paga
                          o preço de venda.
                        </p>
                      )}
                    </div>

                    <div className="space-y-2">
                      <Label className="text-foreground">
                        Texto do Selo
                        <span className="ml-2 text-xs font-normal text-muted-foreground">
                          (opcional)
                        </span>
                      </Label>
                      <Input
                        type="text"
                        name="offer_badge_text"
                        value={formData.offer_badge_text ?? ""}
                        onChange={handleOfferBadgeTextChange}
                        placeholder={DEFAULT_OFFER_BADGE_TEXT}
                        maxLength={OFFER_BADGE_MAX_LENGTH}
                        className={
                          validationErrors.offer_badge_text
                            ? "bg-background border-red-500 dark:border-red-400 text-foreground"
                            : "bg-background border-input text-foreground"
                        }
                      />
                      {validationErrors.offer_badge_text ? (
                        <p className="text-sm text-red-600 dark:text-red-400">
                          {validationErrors.offer_badge_text}
                        </p>
                      ) : (
                        <p className="text-xs text-muted-foreground">
                          Em branco vira "{DEFAULT_OFFER_BADGE_TEXT}". Máximo
                          de {OFFER_BADGE_MAX_LENGTH} caracteres.
                        </p>
                      )}
                    </div>

                    {formData.offer_previous_price != null &&
                      formData.price != null &&
                      formData.offer_previous_price > formData.price && (
                        <p className="md:col-span-2 text-xs text-green-600 dark:text-green-400">
                          Desconto anunciado:{" "}
                          <strong>
                            {new Intl.NumberFormat("pt-BR", {
                              style: "currency",
                              currency: "BRL",
                            }).format(
                              formData.offer_previous_price - formData.price,
                            )}
                          </strong>
                        </p>
                      )}
                  </div>
                )}
              </div>

              {/* Descrição */}
              <div className="space-y-2">
                <Label className="text-foreground">Descrição</Label>
                <Textarea
                  name="description"
                  value={formData.description}
                  onChange={handleInputChange}
                  placeholder="Descreva detalhes adicionais do veículo, equipamentos, estado de conservação, histórico, etc."
                  className={
                    validationErrors.description
                      ? "border-red-500 dark:border-red-400"
                      : ""
                  }
                />
                {validationErrors.description && (
                  <p className="text-sm text-red-600 dark:text-red-400">
                    {validationErrors.description}
                  </p>
                )}
              </div>

              <div className="flex flex-col sm:flex-row gap-4 justify-end pt-4 border-t border-border">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => navigate("/admin/estoque")}
                  className="w-full sm:w-auto"
                >
                  Cancelar
                </Button>
                <Button
                  type="submit"
                  disabled={
                    loading ||
                    isSubmitting ||
                    isUploadingImages ||
                    !formData.type ||
                    !formData.brand_id ||
                    (typeof formData.brand_id === "string" &&
                      formData.brand_id.trim() === "") ||
                    !formData.model_id ||
                    (typeof formData.model_id === "string" &&
                      formData.model_id.trim() === "") ||
                    !formData.price ||
                    formData.price <= 0 ||
                    !formData.year ||
                    formData.year <= 0 ||
                    formData.mileage === undefined ||
                    formData.mileage < 0 ||
                    !formData.images ||
                    formData.images.length === 0
                  }
                  className="w-full sm:w-auto"
                >
                  {loading
                    ? "Carregando..."
                    : isUploadingImages
                      ? "Enviando imagens..."
                      : isSubmitting
                        ? "Salvando..."
                        : "Salvar"}
                </Button>
              </div>
            </fieldset>
          </form>
        </CardContent>
      </Card>
    </AdminPageContainer>
  );
}
