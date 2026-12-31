-- Production integration foundation for Supabase PostgreSQL.
-- Apply to a new project as the database owner. Review before production use.
begin;
create extension if not exists pgcrypto;
create type public.member_role as enum ('owner','procurement','kitchen','accounts','readonly');
create type public.order_status as enum ('placed','confirmed','prepared','quality_checked','dispatched','out_for_delivery','delivered','cancelled','partial','returned','disputed');
create type public.payment_status as enum ('pending','paid','failed','refunded','cod_pending','cod_collected');
create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  name text, created_at timestamptz not null default now()
);
create table public.app_admins (
  user_id uuid primary key references auth.users(id) on delete cascade,
  created_at timestamptz not null default now()
);
create table public.institutions (
  id uuid primary key default gen_random_uuid(), name text not null, institution_type text,
  department text, kitchen text, approved boolean not null default false,
  created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create table public.institution_members (
  institution_id uuid not null references public.institutions on delete cascade,
  user_id uuid not null references auth.users on delete cascade, role public.member_role not null,
  created_at timestamptz not null default now(), primary key(institution_id,user_id)
);
create index on public.institution_members(user_id);
create table public.addresses (
  id uuid primary key default gen_random_uuid(), institution_id uuid not null references public.institutions,
  address text not null, city text not null, state text not null, postal_code text not null,
  instructions text, is_default boolean not null default false, created_at timestamptz not null default now()
);
create unique index one_default_address on public.addresses(institution_id) where is_default;
create table public.suppliers (
  id uuid primary key default gen_random_uuid(), name text not null, contact text not null,
  farm_location text not null, verified_at timestamptz, verified_by uuid references auth.users,
  created_at timestamptz not null default now()
);
create table public.categories (
  id uuid primary key default gen_random_uuid(), name text not null unique
);
create table public.products (
  id uuid primary key default gen_random_uuid(), category_id uuid not null references public.categories,
  name text not null, description text not null default '', aliases text[] not null default '{}',
  image_path text, unit text not null check(unit in ('kg','quintal')),
  price numeric(12,2) not null check(price>0), moq numeric(12,3) not null check(moq>0),
  increment numeric(12,3) not null check(increment>0), active boolean not null default false,
  created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create table public.supplier_products (
  supplier_id uuid not null references public.suppliers, product_id uuid not null references public.products,
  available_quantity numeric(12,3) not null default 0 check(available_quantity>=0),
  harvest_date date, primary key(supplier_id,product_id)
);
create table public.inventory (
  product_id uuid primary key references public.products, stock numeric(12,3) not null default 0 check(stock>=0),
  reserved numeric(12,3) not null default 0 check(reserved>=0 and reserved<=stock),
  incoming numeric(12,3) not null default 0 check(incoming>=0), updated_at timestamptz not null default now()
);
create table public.pricing_tiers (
  product_id uuid not null references public.products, minimum numeric(12,3) not null check(minimum>0),
  price numeric(12,2) not null check(price>0), primary key(product_id,minimum)
);
create table public.delivery_slots (
  id uuid primary key default gen_random_uuid(), starts_at timestamptz not null, ends_at timestamptz not null,
  capacity integer not null check(capacity>0), booked integer not null default 0 check(booked>=0 and booked<=capacity),
  active boolean not null default false, check(ends_at>starts_at)
);
create table public.carts (
  id uuid primary key default gen_random_uuid(), institution_id uuid not null references public.institutions,
  user_id uuid not null references auth.users, updated_at timestamptz not null default now(),
  unique(institution_id,user_id)
);
create table public.cart_items (
  cart_id uuid not null references public.carts on delete cascade, product_id uuid not null references public.products,
  quantity numeric(12,3) not null check(quantity>0), quoted_price numeric(12,2) not null check(quoted_price>0),
  primary key(cart_id,product_id)
);
create table public.orders (
  id uuid primary key default gen_random_uuid(), institution_id uuid not null references public.institutions,
  created_by uuid not null references auth.users, request_key text not null,
  status public.order_status not null default 'placed', payment public.payment_status not null default 'cod_pending',
  slot_id uuid not null references public.delivery_slots, address_snapshot text not null,
  contact_snapshot text not null, notes text not null default '', subtotal numeric(14,2) not null check(subtotal>=0),
  tax numeric(14,2) not null default 0 check(tax>=0), delivery_fee numeric(14,2) not null default 0 check(delivery_fee>=0),
  created_at timestamptz not null default now(), unique(institution_id,request_key)
);
create index on public.orders(institution_id,created_at desc);
create table public.order_items (
  id uuid primary key default gen_random_uuid(), order_id uuid not null references public.orders,
  product_id uuid not null references public.products, name_snapshot text not null, unit_snapshot text not null,
  quantity numeric(12,3) not null check(quantity>0), unit_price numeric(12,2) not null check(unit_price>0)
);
create index on public.order_items(order_id);
create table public.payments (
  id uuid primary key default gen_random_uuid(), order_id uuid not null references public.orders,
  provider text not null, provider_order_id text unique, provider_payment_id text unique,
  status public.payment_status not null default 'pending', amount numeric(14,2) not null check(amount>=0),
  created_at timestamptz not null default now()
);
create table public.payment_events (
  provider text not null, event_id text not null, received_at timestamptz not null default now(),
  primary key(provider,event_id)
);
create table public.shipments (
  id uuid primary key default gen_random_uuid(), order_id uuid not null unique references public.orders,
  dispatch_details text, receiver text, delivered_at timestamptz, quantity_received jsonb
);
create table public.shipment_events (
  id uuid primary key default gen_random_uuid(), shipment_id uuid not null references public.shipments,
  status public.order_status not null, actor_id uuid references auth.users, note text,
  created_at timestamptz not null default now()
);
create table public.notifications (
  id uuid primary key default gen_random_uuid(), institution_id uuid not null references public.institutions,
  user_id uuid references auth.users, order_id uuid references public.orders, message text not null,
  read_at timestamptz, created_at timestamptz not null default now()
);
create table public.notification_preferences (
  user_id uuid primary key references auth.users on delete cascade, in_app boolean not null default true,
  email boolean not null default false
);
create table public.saved_lists (
  id uuid primary key default gen_random_uuid(), institution_id uuid not null references public.institutions,
  name text not null, created_by uuid not null references auth.users, created_at timestamptz not null default now()
);
create table public.saved_list_items (
  list_id uuid not null references public.saved_lists on delete cascade, product_id uuid not null references public.products,
  quantity numeric(12,3) not null check(quantity>0), primary key(list_id,product_id)
);
create table public.quality_inspections (
  id uuid primary key default gen_random_uuid(), product_id uuid not null references public.products,
  order_id uuid references public.orders, inspector_id uuid not null references auth.users,
  scores jsonb not null, notes text, created_at timestamptz not null default now()
);
create table public.invoices (
  id uuid primary key default gen_random_uuid(), order_id uuid not null unique references public.orders,
  document_path text not null, created_at timestamptz not null default now()
);
create table public.support_tickets (
  id uuid primary key default gen_random_uuid(), institution_id uuid not null references public.institutions,
  order_id uuid references public.orders, created_by uuid not null references auth.users,
  message text not null, status text not null default 'open', created_at timestamptz not null default now()
);
create table public.audit_logs (
  id uuid primary key default gen_random_uuid(), actor_id uuid references auth.users,
  institution_id uuid references public.institutions, action text not null, entity_id uuid,
  details jsonb not null default '{}', created_at timestamptz not null default now()
);
create table public.inventory_movements (
  id uuid primary key default gen_random_uuid(), product_id uuid not null references public.products,
  order_id uuid references public.orders, delta numeric(12,3) not null, reason text not null,
  actor_id uuid references auth.users, created_at timestamptz not null default now()
);

-- Trusted helpers avoid recursive membership policies. Admin membership is provisioned server-side.
create function public.is_admin() returns boolean language sql stable security definer set search_path='' as $$
  select exists(select 1 from public.app_admins where user_id=auth.uid())
$$;
create function public.is_member(i uuid) returns boolean language sql stable security definer set search_path='' as $$
  select exists(select 1 from public.institution_members where institution_id=i and user_id=auth.uid())
$$;
create function public.can_order(i uuid) returns boolean language sql stable security definer set search_path='' as $$
  select exists(select 1 from public.institution_members m join public.institutions t on t.id=m.institution_id
    where m.institution_id=i and m.user_id=auth.uid() and t.approved and m.role in ('owner','procurement','kitchen'))
$$;
revoke all on function public.is_admin(), public.is_member(uuid), public.can_order(uuid) from public;
grant execute on function public.is_admin(), public.is_member(uuid), public.can_order(uuid) to authenticated;

-- Default deny on every table. Mutations to operational records use trusted server endpoints.
do $$ declare t record; begin
  for t in select tablename from pg_tables where schemaname='public' loop
    execute format('alter table public.%I enable row level security',t.tablename);
    execute format('revoke all on public.%I from anon, authenticated',t.tablename);
  end loop;
end $$;
grant select on public.profiles,public.institutions,public.institution_members,public.addresses,
  public.categories,public.products,public.inventory,public.pricing_tiers,public.delivery_slots,
  public.carts,public.cart_items,public.orders,public.order_items,public.payments,public.shipments,
  public.shipment_events,public.notifications,public.saved_lists,public.saved_list_items,public.invoices,
  public.support_tickets,public.suppliers,public.supplier_products,public.quality_inspections,
  public.inventory_movements,public.audit_logs to authenticated;
create policy profile_read on public.profiles for select to authenticated using(id=auth.uid() or public.is_admin());
create policy institution_read on public.institutions for select to authenticated using(public.is_member(id) or public.is_admin());
create policy member_read on public.institution_members for select to authenticated using(public.is_member(institution_id) or public.is_admin());
create policy address_read on public.addresses for select to authenticated using(public.is_member(institution_id) or public.is_admin());
create policy category_read on public.categories for select to authenticated using(true);
create policy product_read on public.products for select to authenticated using(active or public.is_admin());
create policy inventory_read on public.inventory for select to authenticated using(
  public.is_admin() or exists(select 1 from public.products p where p.id=product_id and p.active));
create policy tier_read on public.pricing_tiers for select to authenticated using(
  public.is_admin() or exists(select 1 from public.products p where p.id=product_id and p.active));
create policy slot_read on public.delivery_slots for select to authenticated using(active or public.is_admin());
create policy cart_read on public.carts for select to authenticated using(user_id=auth.uid() and public.is_member(institution_id));
create policy cart_item_read on public.cart_items for select to authenticated using(
  exists(select 1 from public.carts c where c.id=cart_id and c.user_id=auth.uid() and public.is_member(c.institution_id)));
create policy order_read on public.orders for select to authenticated using(public.is_member(institution_id) or public.is_admin());
create policy item_read on public.order_items for select to authenticated using(
  exists(select 1 from public.orders o where o.id=order_id and (public.is_member(o.institution_id) or public.is_admin())));
create policy payment_read on public.payments for select to authenticated using(
  exists(select 1 from public.orders o where o.id=order_id and (public.is_member(o.institution_id) or public.is_admin())));
create policy shipment_read on public.shipments for select to authenticated using(
  exists(select 1 from public.orders o where o.id=order_id and (public.is_member(o.institution_id) or public.is_admin())));
create policy event_read on public.shipment_events for select to authenticated using(
  exists(select 1 from public.shipments s join public.orders o on o.id=s.order_id
    where s.id=shipment_id and (public.is_member(o.institution_id) or public.is_admin())));
create policy notice_read on public.notifications for select to authenticated using(
  public.is_member(institution_id) and (user_id is null or user_id=auth.uid()));
create policy list_read on public.saved_lists for select to authenticated using(public.is_member(institution_id));
create policy list_item_read on public.saved_list_items for select to authenticated using(
  exists(select 1 from public.saved_lists l where l.id=list_id and public.is_member(l.institution_id)));
create policy invoice_read on public.invoices for select to authenticated using(
  exists(select 1 from public.orders o where o.id=order_id and (public.is_member(o.institution_id) or public.is_admin())));
create policy ticket_read on public.support_tickets for select to authenticated using(public.is_member(institution_id) or public.is_admin());
do $$ declare t text; begin
  foreach t in array array['suppliers','supplier_products','quality_inspections','inventory_movements','audit_logs'] loop
    execute format('create policy admin_read on public.%I for select to authenticated using(public.is_admin())',t);
  end loop;
end $$;

-- Atomic COD checkout. The caller supplies quantities and expected prices, never the final total.
create function public.place_cod_order(
  institution uuid, request_id text, slot uuid, delivery_address text, contact text, notes text, lines jsonb
) returns uuid language plpgsql security definer set search_path='' as $$
declare
  oid uuid; line jsonb; pid uuid; qty numeric; quoted numeric; actual numeric;
  p public.products%rowtype; inv public.inventory%rowtype; amount numeric:=0; sl public.delivery_slots%rowtype;
begin
  if auth.uid() is null or not public.can_order(institution) then raise exception 'Not authorized'; end if;
  if length(request_id) not between 8 and 80 or length(trim(delivery_address)) not between 1 and 400
    or length(trim(contact)) not between 1 and 200 or length(coalesce(notes,''))>1000 then raise exception 'Invalid details'; end if;
  -- Serialize requests for this institution, including duplicate submissions.
  perform 1 from public.institutions where id=institution for update;
  select id into oid from public.orders where institution_id=institution and request_key=request_id;
  if oid is not null then return oid; end if;
  if lines is null or jsonb_typeof(lines)<>'array' then raise exception 'Invalid lines'; end if;
  if jsonb_array_length(lines) not between 1 and 100 then raise exception 'Invalid lines'; end if;
  if (select count(distinct x->>'productId') from jsonb_array_elements(lines) x)<>jsonb_array_length(lines)
    then raise exception 'Duplicate product'; end if;
  select * into sl from public.delivery_slots where id=slot for update;
  if not found or not sl.active or sl.starts_at<=now() or sl.booked>=sl.capacity then raise exception 'Slot unavailable'; end if;
  insert into public.orders(institution_id,created_by,request_key,slot_id,address_snapshot,contact_snapshot,notes,subtotal)
    values(institution,auth.uid(),request_id,slot,delivery_address,contact,coalesce(notes,''),0) returning id into oid;
  -- Stable lock order prevents inventory deadlocks across institutions.
  for line in select value from jsonb_array_elements(lines) order by value->>'productId' loop
    pid:=(line->>'productId')::uuid; qty:=(line->>'quantity')::numeric; quoted:=(line->>'price')::numeric;
    select * into p from public.products where id=pid and active for share;
    if not found or qty is null or qty<p.moq or mod(qty-p.moq,p.increment)<>0 then raise exception 'Invalid quantity'; end if;
    select * into inv from public.inventory where product_id=pid for update;
    if not found or inv.stock-inv.reserved<qty then raise exception 'Insufficient stock'; end if;
    select price into actual from public.pricing_tiers where product_id=pid and minimum<=qty order by minimum desc limit 1;
    actual:=coalesce(actual,p.price);
    if quoted is distinct from actual then raise exception 'Price changed'; end if;
    insert into public.order_items(order_id,product_id,name_snapshot,unit_snapshot,quantity,unit_price)
      values(oid,pid,p.name,p.unit,qty,actual);
    update public.inventory set stock=stock-qty,updated_at=now() where product_id=pid;
    insert into public.inventory_movements(product_id,order_id,delta,reason,actor_id)
      values(pid,oid,-qty,'Order placed',auth.uid());
    amount:=amount+qty*actual;
  end loop;
  update public.orders set subtotal=amount where id=oid;
  update public.delivery_slots set booked=booked+1 where id=slot;
  insert into public.shipments(order_id) values(oid);
  insert into public.shipment_events(shipment_id,status,actor_id)
    select id,'placed',auth.uid() from public.shipments where order_id=oid;
  insert into public.notifications(institution_id,order_id,message) values(institution,oid,'Order placed');
  insert into public.audit_logs(actor_id,institution_id,action,entity_id) values(auth.uid(),institution,'order.placed',oid);
  return oid;
end $$;
revoke all on function public.place_cod_order(uuid,text,uuid,text,text,text,jsonb) from public,anon;
grant execute on function public.place_cod_order(uuid,text,uuid,text,text,text,jsonb) to authenticated;
commit;
