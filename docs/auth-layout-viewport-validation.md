# Validação de altura das telas de autenticação

O shell compartilhado recebeu uma variante compacta para `/login` e `/registrar`. Em desktop, a página passa a ocupar `100vh`, o shell usa a altura disponível do viewport e o overflow externo é ocultado.

A compactação foi aplicada ao formulário e ao painel visual por meio de classes próprias dos respectivos CSS Modules. O dashboard demonstrativo recebeu redução de espaçamentos, padding e altura do gráfico para permanecer completamente visível dentro do painel.

No `/login`, a medição final confirmou `documentHeight` igual a `innerHeight`, com o painel visual, o dashboard, o rodapé e o formulário contidos no shell. No `/registrar`, a validação visual confirmou que os quatro campos, o botão de cadastro, o rodapé e o dashboard permanecem visíveis dentro da seção, sem barra de rolagem externa no desktop.
