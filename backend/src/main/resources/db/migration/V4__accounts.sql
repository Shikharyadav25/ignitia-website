create table accounts (
    id uuid primary key,
    username varchar(32) not null unique,
    password_salt bytea not null,
    password_hash bytea not null,
    created_at timestamptz not null default now()
);

create table account_sessions (
    token_hash bytea primary key,
    account_id uuid not null references accounts(id) on delete cascade,
    expires_at timestamptz not null
);

create index account_sessions_expiry on account_sessions(expires_at);

alter table registrations add column account_id uuid references accounts(id);
create unique index registrations_account_event on registrations(account_id, event_id) where account_id is not null;
