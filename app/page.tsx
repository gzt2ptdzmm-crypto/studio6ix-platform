import Home from "./Home";
import { localBusinessJsonLd } from "./seo";
export default function HomePage() {
  const schema = localBusinessJsonLd();
  return <>
    {schema && <script type="application/ld+json" dangerouslySetInnerHTML={{
      __html: JSON.stringify(schema).replace(/</g,"\\u003c"),
    }}/>}
    <Home/>
  </>;
}
