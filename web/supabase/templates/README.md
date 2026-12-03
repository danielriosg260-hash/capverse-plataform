# Correos de autenticación de CAPVERSE

| Plantilla en Supabase | Archivo HTML | Asunto |
| --- | --- | --- |
| Confirm sign up | [confirmation.html](confirmation.html) | Confirma tu correo en CAPVERSE |
| Reset password | [recovery.html](recovery.html) | Restablece tu contraseña en CAPVERSE |
| Change email address | [email_change.html](email_change.html) | Confirma el cambio de correo en CAPVERSE |
| Invite user | [invite.html](invite.html) | Te invitamos a CAPVERSE |
| Magic link | [magic_link.html](magic_link.html) | Tu enlace de acceso a CAPVERSE |
| Reauthentication | [reauthentication.html](reauthentication.html) | Tu código de verificación de CAPVERSE |

## Cómo instalarlos en el panel

1. Abre el proyecto correcto en Supabase y entra en **Authentication → Email Templates**. Selecciona la plantilla de autenticación de la primera columna, dentro de **Authentication**, para distinguirla de la notificación posterior a un cambio. [Editor Email Templates](https://supabase.com/dashboard/project/_/auth/templates)
2. Copia el asunto de la tabla al campo **Subject**. Abre el archivo indicado como texto en UTF-8 y copia el documento completo, desde `<!doctype html>` hasta `</html>`, al campo **Body** del editor HTML. Por ejemplo, desde la raíz del repositorio puedes copiar el primer cuerpo al portapapeles con PowerShell.

   ```powershell
   Get-Content -Raw -Encoding UTF8 -LiteralPath 'web/supabase/templates/confirmation.html' | Set-Clipboard
   ```

3. Pulsa **Save changes** en esa plantilla y repite el procedimiento con las otras cinco. Conserva literalmente las llaves de las variables. La vista previa del editor puede sustituirlas por valores de ejemplo. [Guía oficial de edición](https://supabase.com/docs/guides/auth/auth-email-templates#editing-email-templates)

## Variables y alcance

- Los cinco correos con enlace usan `{{ .ConfirmationURL }}` en el botón y el enlace de respaldo. Supabase genera la verificación, el destino y, si procede, el enlace correspondiente a cada dirección para un cambio de correo.
- Reautenticación muestra `{{ .Token }}` en el cuerpo. El usuario lo introduce en la pantalla que lo solicitó. El asunto permanece fijo y el código no aparece en la línea de asunto.
- El enlace de acceso se mantiene en el modo **Magic link**. Los códigos de inicio de sesión por correo y la reautenticación son flujos distintos. Instalar estas plantillas no habilita nuevas pantallas ni activa proveedores. [Variables oficiales](https://supabase.com/docs/guides/auth/auth-email-templates#template-variables) · [Acceso sin contraseña](https://supabase.com/docs/guides/auth/auth-email-passwordless)
- La fotografía enlaza a un JPEG editorial público de la Preview. El wordmark, el título y la acción se mantienen como texto cuando el cliente bloquea las imágenes. Si cambia el host, sustituye la URL absoluta de la foto por la de un JPEG público antes de guardar los seis cuerpos.

La revisión visual usa enlaces y códigos de ejemplo. Para comprobar la entrega y el renderizado nativo, después de instalar las plantillas genera correos de prueba con cuentas autorizadas y revísalos en Gmail, Outlook y Apple Mail.
