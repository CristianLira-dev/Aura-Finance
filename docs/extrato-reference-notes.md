# Referência estrutural do extrato

Fonte analisada: PDF anexado pelo usuário, com cinco páginas, usado exclusivamente como referência visual e estrutural. Nenhum lançamento ou dado do PDF deve ser importado para a conta do Aura Finance.

## Elementos observados

- Cabeçalho com marca, identificação resumida da conta e período do extrato.
- Indicação explícita de que os valores estão em reais.
- Resumo inicial com saldo inicial, rendimento líquido, total de entradas, total de saídas e saldo final do período.
- Seção de movimentações organizada cronologicamente por dia.
- Para cada dia, agrupamento de total de entradas e/ou total de saídas.
- Cada movimentação apresenta descrição, contraparte/detalhe quando disponível e valor.
- Saldo do dia após o agrupamento diário.
- Rodapé com observações institucionais e paginação.

## Adaptação para o Aura Finance

O PDF do Aura Finance deve usar a identidade visual existente do projeto, baseada em azul, branco e preto, sem gradientes. A identificação da conta deve ser genérica e derivada apenas do usuário autenticado, sem copiar nome, CNPJ, agência, conta ou qualquer outro dado do PDF de referência.

Os três formatos devem ser gerados somente a partir das transações financeiras já persistidas para o usuário autenticado, respeitando o período selecionado:

- **PDF:** relatório legível com resumo do período, movimentações por data, totais de entradas/saídas e saldo diário.
- **CSV:** arquivo tabular com colunas de data, tipo, descrição, categoria, valor e sinal/saldo quando aplicável.
- **OFX:** arquivo de intercâmbio financeiro com transações do período, valores positivos para receitas e negativos para despesas, identificadores únicos e saldo final.

A implementação não deve criar, editar, duplicar, importar ou excluir transações. A exportação é uma operação de leitura.

## Revisão visual do protótipo gerado

A primeira renderização revelou que os cartões do resumo e os totais diários estavam deslocados por dependerem do cursor interno do PDFKit durante cada chamada de texto. O layout foi corrigido usando coordenadas fixas por bloco. A segunda renderização confirmou os quatro cartões alinhados horizontalmente, os cabeçalhos de cada dia em uma linha própria, as movimentações legíveis e o rodapé separado do conteúdo.
