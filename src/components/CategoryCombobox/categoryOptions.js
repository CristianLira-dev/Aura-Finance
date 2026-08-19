export const categoryOptions = {
  expense: [
    "Alimentação",
    "Transporte",
    "Moradia",
    "Saúde",
    "Educação",
    "Lazer",
    "Compras",
    "Contas",
    "Assinaturas",
    "Outros",
  ],
  income: [
    "Salário",
    "Freelance",
    "Investimentos",
    "Vendas",
    "Comissões",
    "Benefícios",
    "Rendimentos",
    "Reembolsos",
    "Bônus",
    "Outros",
  ],
  investment: [
    "Ações",
    "Fundos imobiliários",
    "Renda fixa",
    "Tesouro Direto",
    "Criptomoedas",
    "Previdência",
    "Poupança",
    "ETFs",
    "Câmbio",
    "Outros",
  ],
};

export function normalize(value) {
  return String(value || "").trim().toLocaleLowerCase("pt-BR");
}

export function getCategorySuggestions(type, value) {
  const options = categoryOptions[type] || categoryOptions.expense;
  const query = normalize(value);
  const filtered = options.filter((option) => normalize(option).includes(query));
  const customOption = value.trim() && filtered.length === 0
    ? [{ value: value.trim(), label: `Usar “${value.trim()}”`, isCustom: true }]
    : [];

  return [
    ...filtered.map((option) => ({ value: option, label: option, isCustom: false })),
    ...customOption,
  ];
}
