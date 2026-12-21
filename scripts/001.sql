CREATE EXTENSION IF NOT EXISTS btree_gist;
CREATE SCHEMA six;
SET LOCAL search_path=six,public;
CREATE TABLE services(id serial PRIMARY KEY,name text not null,price int not null CHECK(price>=0),minutes int not null CHECK(minutes between 15 and 480),tool int NOT NULL,active boolean DEFAULT true);
INSERT INTO services(name,price,minutes,tool) VALUES ('Signature Haircut',35,60,0),('Haircut + Beard',50,60,1),('Beard Trim',25,30,2),('Kids Haircut',30,60,3);
CREATE TABLE barbers(id serial PRIMARY KEY,name text not null, bio text default '',active boolean DEFAULT true);
INSERT INTO barbers(name) values('Studio 6IX');
CREATE TABLE hours(day int primary key,opens time,closes time,pause time,resume time, CHECK(opens < closes),CHECK(pause < resume));
INSERT INTO hours SELECT i,'10:00'::time,'18:00'::time,NULL,NULL FROM generate_series(1,6)i;
CREATE TABLE blocks(id serial primary key,barber int references barbers, starts timestamptz not null,ends timestamptz not null,reason text,check(starts<ends));
CREATE TABLE bookings(
 ref text primary key,request_id uuid unique not null, fingerprint text not null,
 barber int not null references barbers,service int not null references services,
 title text not null,price int not null,minutes int not null,starts timestamptz not null,ends timestamptz not null,
 name text not null,email text,phone text,notes text,status text not null default 'confirmed' CHECK(status in ('confirmed','accepted','cancelled','completed','no-show')),
 version integer not null default 1,created timestamptz default now(),CHECK(starts<ends),
 EXCLUDE USING gist (barber WITH =,tstzrange(starts,ends,'[)') WITH &&) WHERE (status <> 'cancelled'));
CREATE TABLE jobs(id serial primary key,ref text references bookings, version int not null, kind text not null, channel text not null,due timestamptz default now(),sent timestamptz,attempts int default 0,error text);
CREATE INDEX pending ON jobs(due) WHERE sent IS NULL;
CREATE TABLE works(id serial primary key,title text not null,photo bytea not null,before bytea);
CREATE TABLE config(id int primary key, profile jsonb not null);
INSERT INTO config VALUES (1,'{}');
CREATE TABLE rate(key text primary key, hits integer, expires timestamptz);
