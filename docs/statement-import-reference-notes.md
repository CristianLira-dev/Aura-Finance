# Referência visual do extrato anexado

Fonte analisada: `/home/ubuntu/upload/6a19e4b5-e3d5-4588-a723-9aa142667dae-2026-07-31-2026-08-14.pdf`

## Estrutura geral observada

O PDF do Nubank é um extrato consolidado por período, com cabeçalho contendo intervalo de datas, titular, agência/conta e um resumo financeiro. As movimentações aparecem agrupadas por dia, sempre em português e com valores em reais.

## Resumo de topo identificado

- Período exibido: `31 DE JULHO DE 2026 à 14 DE AGOSTO DE 2026`
- Bloco de resumo com: `Saldo inicial`, `Rendimento líquido`, `Total de entradas`, `Total de saídas`, `Saldo final do período`
- Exibição monetária em formato brasileiro, por exemplo `R$ 678,46`

## Padrão das movimentações

Cada dia possui um cabeçalho como `01 AGO 2026`, `02 AGO 2026`, etc. Dentro de cada dia aparecem:

- Um subtotal do dia por tipo, como `Total de entradas` ou `Total de saídas`
- Linhas de transação com um rótulo primário, como:
  - `Compra no débito`
  - `Transferência Recebida`
  - `Transferência recebida pelo Pix`
  - `Transferência enviada pelo Pix`
  - `Pagamento do boleto efetuado`
- Um complemento descritivo do favorecido/estabelecimento, como:
  - `NALDO RELOGIOS`
  - `MercadoPadaria`
  - `SNACK PLACE LTDA`
  - `Cia Piratininga de Força e Luz`
  - nomes de pessoas e instituições em transações Pix
- Um valor monetário por transação, sem sinal explícito em algumas linhas individuais, enquanto o subtotal do bloco traz `+` para entradas e `-` para saídas
- Fechamento diário com `Saldo do dia`

## Implicações para o parser flexível

1. O parser não deve depender de um único banco. Ele deve normalizar qualquer arquivo estruturado para os campos internos do Aura Finance: `date`, `description`, `amount`, `type`, `category`.
2. O PDF analisado reforça regras de categorização por descrição, por exemplo:
   - `Compra no débito` + nome de mercado/padaria → provável `Alimentação`
   - `Uber`, `99`, `transporte` → provável `Transporte`
   - `Netflix`, `Spotify` → provável `Assinaturas`
   - `Pix`, `Transferência`, `Recebida` → provável `Receita`/`Transferências`
3. Para CSV e OFX, devemos aceitar descrições livres e inferir `type` a partir do sinal do valor quando possível.
4. A detecção de duplicidade deve comparar pelo menos `date`, `amount` e `description` normalizada.
5. A interface de revisão precisa mostrar separadamente:
   - descrição original importada
   - categoria sugerida
   - tipo inferido
   - possível duplicidade
   - seleção manual para importar ou ignorar

## Observações de UX para a prévia

Como o extrato do Nubank agrupa transações por dia, a tabela de prévia do Aura Finance deve permitir leitura rápida de data, descrição, categoria, tipo, valor e status de duplicidade, mesmo que o arquivo original venha em outro layout.
