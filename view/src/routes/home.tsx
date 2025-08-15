import { createRoute } from "@tanstack/react-router";
import { Button } from "../components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "../components/ui/card";
import { Calendar, Download, Plus, Search } from "lucide-react";
import { Link } from "@tanstack/react-router";
import { rootRoute } from "./root";

function HomeRoute() {
  return (
    <div className="container mx-auto px-6">
      <div className="text-center mb-12">
        <h1 className="text-5xl font-bold text-gray-900 mb-6">
          🏦 Feriados Bancários Nacionais
        </h1>
        <p className="text-xl text-gray-600 max-w-3xl mx-auto">
          Gerencie e visualize feriados bancários nacionais da ANBIMA com funcionalidades avançadas 
          de exportação e integração com calendários.
        </p>
      </div>

      <div className="grid md:grid-cols-3 gap-8 mb-12">
        <Card className="text-center">
          <CardHeader>
            <div className="mx-auto w-12 h-12 bg-blue-100 rounded-full flex items-center justify-center mb-4">
              <Plus className="h-6 w-6 text-blue-600" />
            </div>
            <CardTitle>Google Calendar</CardTitle>
            <CardDescription>
              Adicione feriados automaticamente ao seu Google Calendar
            </CardDescription>
          </CardHeader>
          <CardContent>
            <p className="text-gray-600 mb-4">
              Sincronize todos os feriados bancários de um ano específico com seu calendário pessoal.
            </p>
            <Link to="/feriados">
              <Button className="w-full">
                Começar
              </Button>
            </Link>
          </CardContent>
        </Card>

        <Card className="text-center">
          <CardHeader>
            <div className="mx-auto w-12 h-12 bg-green-100 rounded-full flex items-center justify-center mb-4">
              <Download className="h-6 w-6 text-green-600" />
            </div>
            <CardTitle>Exportar CSV</CardTitle>
            <CardDescription>
              Baixe listas de feriados em formato CSV
            </CardDescription>
          </CardHeader>
          <CardContent>
            <p className="text-gray-600 mb-4">
              Exporte feriados de qualquer ano em formato CSV para uso em planilhas e sistemas.
            </p>
            <Link to="/feriados">
              <Button variant="outline" className="w-full">
                Exportar
              </Button>
            </Link>
          </CardContent>
        </Card>

        <Card className="text-center">
          <CardHeader>
            <div className="mx-auto w-12 h-12 bg-purple-100 rounded-full flex items-center justify-center mb-4">
              <Calendar className="h-6 w-6 text-purple-600" />
            </div>
            <CardTitle>Calendário Visual</CardTitle>
            <CardDescription>
              Visualize feriados em calendário interativo
            </CardDescription>
          </CardHeader>
          <CardContent>
            <p className="text-gray-600 mb-4">
              Explore feriados em um calendário visual intuitivo com busca por ano.
            </p>
            <Link to="/feriados">
              <Button variant="outline" className="w-full">
                Visualizar
              </Button>
            </Link>
          </CardContent>
        </Card>
      </div>

      <div className="bg-white rounded-lg shadow-sm border p-8 text-center">
        <h2 className="text-2xl font-semibold text-gray-900 mb-4">
          🚀 Comece Agora
        </h2>
        <p className="text-gray-600 mb-6 max-w-2xl mx-auto">
          Acesse a página de feriados para começar a usar todas as funcionalidades. 
          Selecione um ano e explore as opções disponíveis.
        </p>
        <Link to="/feriados">
          <Button size="lg" className="bg-blue-600 hover:bg-blue-700">
            <Search className="h-5 w-5 mr-2" />
            Ir para Feriados
          </Button>
        </Link>
      </div>
    </div>
  );
}

// Export function that creates the route
export const indexRoute = createRoute({
  path: "/",
  component: HomeRoute,
  getParentRoute: () => rootRoute,
});
