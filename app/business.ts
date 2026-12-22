// Public facts matched to the shop's official Booksy and Google Maps listings.
// Hours and pricing are Booksy-listed, not a live availability guarantee.
export const business = {
  name: "Studio 6IX",
  address: "403 Dougall Ave, Caledon, ON",
  streetAddress: "403 Dougall Ave",
  locality: "Caledon",
  region: "Ontario",
  phone: "+19052263109",
  phoneDisplay: "(905) 226-3109",
  email: "studio6barbershop@gmail.com",
  maps: "https://maps.app.goo.gl/NpzZf3TqSD6YLSvX6?g_st=com.openai.chat.ShareExtension",
  popular: [
    {name: "Haircut", duration: 35, price: 40},
    {name: "Haircut & beard", duration: 50, price: 60},
    {name: "Beard", duration: 20, price: 30},
  ],
  hours: [
    {days:"Mon, Wed, Thu",hours:"10:30 AM–1 PM · 1:30–8 PM"},
    {days:"Tue",hours:"Closed"},
    {days:"Fri, Sat",hours:"10 AM–1 PM · 1:30–8 PM"},
    {days:"Sun",hours:"10 AM–1 PM · 1:30–5 PM"},
  ],
} as const;
