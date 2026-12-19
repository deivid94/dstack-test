create table if not exists reservas (
  id serial primary key,
  nome text not null,
  cpf char(11) not null,
  data date not null,
  mesa smallint not null check (mesa >= 1),
  criado_em timestamptz not null default now(),
  constraint reservas_data_mesa_key unique (data, mesa),
  constraint reservas_data_cpf_key unique (data, cpf)
);
