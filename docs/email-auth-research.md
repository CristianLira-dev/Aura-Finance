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

## Diagnóstico do 404 no fluxo de verificação

A causa foi identificada no ambiente local: `VITE_API_URL` não estava definido no arquivo `.env`, então `getApiBase()` retornava uma string vazia e a tela chamava `/api/auth/verify-email` no Vite em `localhost:5173`. O Vite respondia 404 porque o backend Express está em `localhost:3001`.

Foi adicionado um fallback seguro em `src/lib/apiBase.js`: quando a página está em `localhost` ou `127.0.0.1` e `VITE_API_URL` não existe, a API padrão passa a ser `http://localhost:3001`. Em páginas publicadas, a API continua relativa para funcionar com o handler serverless.

A validação local com `invalid@example.com` e código `12345` deixou de retornar 404 e passou a retornar a resposta funcional `Código inválido ou expirado.` do backend, confirmando que a rota foi alcançada corretamente.

## Segunda reprodução do 404

A tela continua sendo servida por `http://localhost:5173`. Foi preparada uma comparação entre o caminho relativo `/api/auth/verify-email` e o caminho absoluto `http://localhost:3001/api/auth/verify-email`; a próxima etapa é capturar os corpos e status retornados para confirmar se há cache de bundle ou processo Vite antigo.

A comparação no console retornou `400 {"error":"Código inválido ou expirado."}` para `/api/auth/verify-email` e para `http://localhost:3001/api/auth/verify-email`, enquanto `/api/auth/resend-verification` retornou `200` nos dois caminhos. Portanto, o processo atualmente ativo não apresenta 404 nessas rotas; um 404 persistente no navegador do usuário indica bundle/cache antigo, outra URL de endpoint ou outro processo/porta diferente do ambiente validado.

A instrumentação temporária do fetch e o clique real no botão `Confirmar e-mail` exibiram `Código inválido ou expirado.` sem 404. A tela está usando o ambiente `http://localhost:5173` com backend `http://localhost:3001` ativo. Também foram encontrados dois processos antigos de desenvolvimento; a instância duplicada foi encerrada, mantendo apenas um Vite e um Express ativos.

## Reprodução do endpoint informado pelo usuário

O POST exato `http://localhost:3001/api/auth/request-password-reset` foi reproduzido na instância Express iniciada às 15:44:37. A rota respondeu `503 Service Unavailable` com `Configure API_KEY_RESEND para ativar os e-mails de autenticação.`; não respondeu 404. A tela `/forgot-password` também exibiu essa mensagem após o envio do formulário. O endpoint `POST /api/auth/verify-email` respondeu `400` para dados inválidos.

## Restrição de destinatários em modo de teste do Resend

O Resend recusou o envio para destinatários de clientes porque a conta ainda está no modo de teste. Nesse modo, o destinatário precisa ser o e-mail autorizado da própria conta; o envio para clientes exige um domínio verificado e um remetente pertencente a esse domínio.

O serviço `backend/email.js` agora converte essa resposta do provedor em uma mensagem localizada e acionável: o usuário é informado de que deve usar o e-mail autorizado para testes ou verificar um domínio para produção. O teste cobre o código `RESEND_TEST_RECIPIENT_RESTRICTED` sem expor o texto cru do provedor na interface.

## Integração EmailJS para códigos de autenticação

O envio será feito pelo endpoint oficial `POST https://api.emailjs.com/api/v1.0/email/send`, usando `service_id`, `template_id`, `user_id` como Public Key e `template_params`. O EmailJS documenta limite de uma requisição por segundo e permite `accessToken` como Private Key opcional para Node.js; a chave privada não será necessária no código inicial se a conta estiver configurada apenas com Public Key.

Para o template de autenticação do AuraFinance, os parâmetros serão `to_email`, `to_name`, `verification_code` e `expires_in_minutes`. O código será gerado e validado no backend, armazenado somente como hash na tabela `auth_codes` e enviado ao template pelo EmailJS.
