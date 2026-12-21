CREATE TABLE six.reviews(
 ref text primary key references six.bookings,
 id serial unique, nickname text not null, rating int not null check(rating between 1 and 5),
 comment text not null, published boolean not null default false,
 submitted timestamptz not null default now()
);
