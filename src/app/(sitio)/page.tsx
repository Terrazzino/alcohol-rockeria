import { Section } from "@/components/ui/section";
import { obtenerCatalogoPublico } from "@/data/catalogo-publico";
import { obtenerInicioPublico } from "@/data/inicio";
import {
  normalizarCriteriosCatalogo,
  type ParametrosUrlCatalogo,
} from "@/domain/catalogo-publico";
import {
  TematicasPublicas,
  CategoriasPublicas,
  FiltrosCatalogoPublico,
  ProductosPublicos,
} from "@/features/catalogo/catalogo-publico";
import {
  ContactoInicio,
  HeroInicio,
  InformacionLocalInicio,
  ProductosDestacadosInicio,
  TrayectoriaInicio,
} from "@/features/inicio/portada";

export const dynamic = "force-dynamic";

interface PaginaInicioProps {
  searchParams: Promise<ParametrosUrlCatalogo>;
}

export default async function PaginaInicio({
  searchParams,
}: PaginaInicioProps) {
  const parametros = await searchParams;
  const criterios = normalizarCriteriosCatalogo(parametros);
  const [catalogo, inicio] = await Promise.all([
    obtenerCatalogoPublico(criterios),
    obtenerInicioPublico(),
  ]);

  return (
    <main id="contenido-principal" className="flex-1">
      <HeroInicio configuracion={inicio.configuracion} />

      <ProductosDestacadosInicio productos={inicio.destacados} />

      <Section
        id="productos"
        eyebrow="Catálogo actual"
        title="Todos los productos"
        description="Buscá por producto, categoría o temática. Los precios son informativos."
      >
        <FiltrosCatalogoPublico
          categorias={catalogo.categorias}
          tematicas={catalogo.tematicas}
          criterios={catalogo.criterios}
          totalResultados={catalogo.paginacion.totalProductos}
        />
        <ProductosPublicos
          criterios={catalogo.criterios}
          productos={catalogo.productos}
          paginacion={catalogo.paginacion}
        />
      </Section>

      <Section
        id="categorias"
        className="border-y border-border bg-background-secondary"
        eyebrow="Explorá"
        title="Categorías"
        description="Entrá directamente a una categoría del catálogo."
      >
        <CategoriasPublicas categorias={catalogo.categorias} />
      </Section>

      <Section
        id="tematicas"
        eyebrow="Encontrá lo que te representa"
        title="Temáticas"
        description="Explorá bandas, equipos y otras temáticas."
      >
        <TematicasPublicas tematicas={catalogo.tematicas} />
      </Section>

      <TrayectoriaInicio configuracion={inicio.configuracion} />
      <InformacionLocalInicio configuracion={inicio.configuracion} />
      <ContactoInicio configuracion={inicio.configuracion} />
    </main>
  );
}
