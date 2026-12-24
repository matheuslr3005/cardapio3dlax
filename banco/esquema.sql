-- Pode rodar quantas vezes quiser: npm run banco

create table if not exists pedidos (
  -- gerado no celular do cliente: reenviar o mesmo pedido não duplica
  id uuid primary key,
  numero bigint generated always as identity,
  restaurante text not null,
  mesa int not null check (mesa > 0),
  estado text not null check (estado in ('aguardando', 'novo', 'preparando', 'pronto', 'entregue', 'cancelado')),
  -- cópia de nome e preço na hora do pedido: mudar o cardápio não muda pedidos feitos
  itens jsonb not null,
  observacao text not null default '',
  total_centavos int not null check (total_centavos > 0),
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now()
);

create index if not exists pedidos_abertos on pedidos (restaurante, criado_em)
  where estado not in ('entregue', 'cancelado');
create index if not exists pedidos_encerrados on pedidos (restaurante, atualizado_em)
  where estado in ('entregue', 'cancelado');

create table if not exists mesas (
  restaurante text not null,
  numero int not null check (numero > 0),
  -- enquanto não vencer, os pedidos da mesa vão direto para a cozinha
  aberta_ate timestamptz,
  primary key (restaurante, numero)
);

create table if not exists tentativas_de_senha (
  restaurante text not null,
  origem text not null,
  em timestamptz not null default now()
);

create index if not exists tentativas_recentes on tentativas_de_senha (restaurante, em);
