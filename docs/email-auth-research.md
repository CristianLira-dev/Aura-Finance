# Pesquisa do fluxo de autenticação por e-mail

## Decisões técnicas

O cadastro usará o Resend para enviar uma mensagem transacional com código próprio de 5 dígitos. O código será armazenado somente em forma de hash, com expiração, contador de tentativas e invalidação após uso.

A repetição a cada 30 dias será avaliada no login. Se a última verificação do usuário tiver mais de 30 dias, o backend gerará um novo código e o frontend direcionará o usuário para a verificação antes de entrar no dashboard. Essa abordagem não exige um worker permanente.

A recuperação de senha usará um token de uso único gerado pelo Supabase Admin (`auth.admin.generateLink` com `type: recovery`). O link enviado pelo Resend apontará para `/resetpassword?email_client=...&token_hash=...`. O backend validará o token com o fluxo Auth do Supabase e atualizará a senha usando a operação administrativa no servidor; nenhum segredo administrativo será enviado ao navegador.

## Referências oficiais consultadas

- Resend Node SDK: https://resend.com/docs/send-with-nodejs
- Resend Send Email API: https://resend.com/docs/api-reference/emails/send-email
- Supabase `generateLink`: https://supabase.com/docs/reference/javascript/auth-admin-generatelink
- Supabase `verifyOtp`: https://supabase.com/docs/reference/javascript/auth-verifyotp
- Supabase `updateUserById`: https://supabase.com/docs/reference/javascript/auth-admin-updateuserbyid
- Supabase password flows: https://supabase.com/docs/guides/auth/passwords

## Validação visual local

- `/forgot-password` carregou no shell de autenticação compacto, com campo de e-mail, botão de envio, retorno para login e composição em dois painéis sem rolagem externa.
- `/resetpassword?email_client=...&token_hash=...` carregou os campos de nova senha e confirmação, usando os parâmetros da URL sem exibir o token na interface.
- A validação foi feita em 18/08/2026 no ambiente local `http://localhost:5173`.
