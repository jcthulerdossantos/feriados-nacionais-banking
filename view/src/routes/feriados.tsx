import { createRoute, type RootRoute } from "@tanstack/react-router";
import { useState, useCallback } from "react";
import { DateChecker } from "../components/chat-interface";
import { HolidaysTable } from "../components/holidays-table";
import { Card, CardContent, CardHeader, CardTitle } from "../components/ui/card";
import { Calendar, Info, AlertCircle } from "lucide-react";

function FeriadosRoute() {
  // Estado reativo para o ano selecionado
  const [selectedYear, setSelectedYear] = useState<number>(2027);

  // Callback para quando uma data é verificada
  const handleDateChecked = useCallback((date: string, isHoliday: boolean, holidayName?: string) => {
    console.log('📅 Data verificada:', { date, isHoliday, holidayName });
    
    // Extrair o ano da data verificada (formato DD/MM/YYYY)
    const dateRegex = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/;
    const match = date.match(dateRegex);
    
    if (match) {
      const [, , , yearStr] = match;
      const year = parseInt(yearStr, 10);
      
      if (year && year >= 2000 && year <= 2099) {
        console.log(`🔄 Ano extraído da data: ${year}, atualizando estado`);
        setSelectedYear(year);
      }
    }
  }, []);

  return (
    <div className="container mx-auto p-4 lg:p-6 space-y-6 lg:space-y-8">
      {/* Header */}
      <div className="text-center space-y-4">
        <h1 className="text-3xl lg:text-4xl font-bold text-gray-900">
          🗓️ Feriados Bancários Nacionais Oficiais
        </h1>
        <p className="text-lg text-gray-600 max-w-3xl mx-auto">
          Sistema para consulta de feriados nacionais bancários oficiais da ANBIMA
        </p>
      </div>

      {/* Lembrete importante */}
      <Card className="border-amber-200 bg-amber-50">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-amber-800">
            <AlertCircle className="h-5 w-5" />
            ⚠️ Lembrete Importante
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-3 text-amber-700">
            <p>
              <strong>Esta ferramenta exibe apenas os feriados nacionais bancários oficiais da ANBIMA.</strong>
            </p>
            <ul className="text-sm space-y-1 ml-4">
              <li>• <strong>Não inclui:</strong> Feriados estaduais, regionais ou municipais</li>
              <li>• <strong>Pode não refletir:</strong> O calendário de outros órgãos ou instituições</li>
              <li>• <strong>Exemplo:</strong> Segunda-feira de carnaval pode ser ponto facultativo em algumas organizações</li>
            </ul>
          </div>
        </CardContent>
      </Card>

      {/* Layout principal: Verificador de Data + Tabela de Feriados */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6 lg:gap-8">
        {/* Coluna esquerda: Verificador de data */}
        <div className="space-y-6">
          <DateChecker onDateChecked={handleDateChecked} />
        </div>

        {/* Coluna direita: Tabela de feriados */}
        <div className="space-y-6">
          <HolidaysTable selectedYear={selectedYear} />
        </div>
      </div>

      {/* Footer informativo */}
      <Card className="bg-gray-50">
        <CardContent className="pt-6">
          <div className="text-center text-sm text-gray-600">
            <p className="mb-2">
              <strong>Fonte dos dados:</strong> ANBIMA - Associação Brasileira das Entidades dos Mercados Financeiro e de Capitais
            </p>
            <p>
              Os dados são atualizados automaticamente e incluem apenas feriados nacionais bancários oficiais.
            </p>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

export const feriadosRoute = (parentRoute: RootRoute) =>
  createRoute({
    path: "/",
    component: FeriadosRoute,
    getParentRoute: () => parentRoute,
  });
