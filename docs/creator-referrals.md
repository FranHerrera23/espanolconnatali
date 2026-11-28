# Referidos al curso

El enlace para la audiencia en ruso es `/course/?ref=<código opaco>`. El código empieza por `c-` y sigue con 10 a 24 letras minúsculas o números. Elegirlo sin nombres ni datos personales. El botón de compra de un referido activo pasa por el sitio antes de abrir Gumroad en la misma pestaña. El enlace a la muestra y su regreso al curso mantienen el código, incluso cuando el navegador bloquea el almacenamiento de sesión.

Configurar la variable de servidor `COURSE_CREATOR_REFERRALS` como un objeto JSON cuyas claves sean esos códigos. Cada registro requiere `affiliateId` como cadena de dígitos. `coupon` es opcional y acepta letras y números. Obtener ambos del producto correcto de Gumroad y activar el registro después de confirmar el acuerdo. El sitio conserva el precio público. Gumroad aplica las condiciones del cupón configurado y decide la atribución de la venta. Un código inactivo abre el checkout estándar.

Los eventos `ecn_creator_view` y `ecn_creator_checkout` usan el código opaco y el paso `course` o `sample`. Confirmar la comisión en el panel de Gumroad con una venta autorizada de extremo a extremo. La derivación a checkout no mide una venta.

Referencias de Gumroad

- [Afiliados](https://gumroad.com/help/article/249-affiliate-faq)
- [Combinar cupón y afiliado](https://gumroad.com/help/article/128-discount-codes)
