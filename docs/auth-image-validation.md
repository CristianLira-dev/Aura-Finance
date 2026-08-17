# Validação da imagem nas telas de autenticação

A imagem `public/assets/aura-mobile-dashboard.png` foi aplicada no painel visual esquerdo compartilhado por `/login` e `/registrar`.

## Verificações realizadas

- `/login` carregou a imagem no painel esquerdo, com moldura escura, enquadramento vertical e o formulário de autenticação preservado no painel direito.
- `/registrar` reutilizou o mesmo painel visual e manteve o formulário de criação de conta no painel direito.
- A imagem ficou responsiva dentro do shell dividido, sem alterar os campos, ações ou a alternância de tema.
- O texto alternativo descreve a prévia do dashboard mobile para acessibilidade.
