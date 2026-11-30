# FISCALPROBR

Cópia local do painel fiscal FISCALPROBR: emissão de NFS-e, captura de XML, carteira do escritório, cobrança, calculadora da reforma (CBS e IBS) e central de créditos.

Esta cópia roda no navegador. Ela não entra na conta Base44, não guarda certificado A1 e não transmite documento ao ambiente nacional, ao SERPRO ou à Alterdata. A transmissão gera chave, protocolo, PDF e XML só nesta demonstração.

## Como entrar

```bash
npm install
npm run dev
```

O painel abre em [http://localhost:3847](http://localhost:3847).

| Perfil | E-mail |
| --- | --- |
| Administrador | dione2010@gmail.com |

A senha do administrador fica só no servidor, na variável `ADMIN_PASSWORD`. Ela não entra no repositório.

Os dados ficam no `localStorage` do navegador. O botão **Restaurar** no topo volta à demonstração inicial.

## O que dá para fazer

- Emitir NFS-e em quatro passos, com busca de serviço, CEP e tomador opcional.
- Transmitir, editar, cancelar, excluir e baixar PDF e XML em Notas emitidas.
- Ver vendas do mês e baixar o lote selecionado.
- Cadastrar empresas, com consulta pública de CNPJ quando a BrasilAPI responde.
- Montar um lote por linha ou por CSV.
- Calcular CBS e IBS de 2026 a 2033.
- Estimar crédito de IBS/CBS a 26,4% sobre as entradas e registrar declaração e pedido.
- Guardar, só neste navegador, os campos de WhatsApp, e-mail, Alterdata e SERPRO.

## Contas de demonstração

As empresas Padaria Bom Pão, Oficina Rio Lontra e Clínica Sorriso Norte são fictícias. Os CNPJs não devem ser usados como cadastro real.
