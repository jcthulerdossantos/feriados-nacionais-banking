import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from './ui/card';
import { Calendar, Info } from 'lucide-react';
import { useGetAllHolidaysForYear } from '../lib/hooks';

interface Holiday {
  date: string;
  name: string;
  dayOfWeek: string;
  formattedDate: string;
}

interface HolidaysData {
  success: boolean;
  year: number;
  holidays: Holiday[];
  totalHolidays: number;
  source: string;
  cacheInfo: {
    totalHolidays: number;
    lastUpdate: string;
  };
}

interface HolidaysTableProps {
  selectedYear: number;
}

export function HolidaysTable({ selectedYear }: HolidaysTableProps) {
  const [holidaysData, setHolidaysData] = useState<HolidaysData | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const { data, isLoading: queryLoading, error: queryError } = useGetAllHolidaysForYear(selectedYear);

  // Atualizar dados quando a query retornar ou o ano mudar
  useEffect(() => {
    console.log(`🔄 HolidaysTable: Ano mudou para ${selectedYear}`);
    
    if (data && data.success) {
      console.log('✅ Dados recebidos da tool GET_ALL_HOLIDAYS_FOR_YEAR:', {
        year: data.year,
        total: data.holidays?.length || 0,
        holidays: data.holidays?.map((h: Holiday) => `${h.formattedDate}: ${h.name}`)
      });
      
      setHolidaysData(data);
      setError(null);
      setIsLoading(false);
    } else if (data && !data.success) {
      console.error('❌ Tool retornou erro:', data);
      setError('Erro ao carregar dados da tool');
      setIsLoading(false);
    }
  }, [data, selectedYear]);

  // Resetar estado quando o ano mudar
  useEffect(() => {
    console.log(`🔄 HolidaysTable: Resetando estado para ano ${selectedYear}`);
    setHolidaysData(null);
    setError(null);
    setIsLoading(true);
  }, [selectedYear]);

  // Renderizar loading
  if (queryLoading || isLoading) {
    return (
      <Card className="w-full">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Calendar className="h-5 w-5" />
            Carregando Feriados de {selectedYear}...
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex items-center justify-center py-8">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-500"></div>
            <span className="ml-3 text-gray-600">Carregando feriados...</span>
          </div>
        </CardContent>
      </Card>
    );
  }

  // Renderizar erro
  if (queryError || error) {
    return (
      <Card className="w-full border-red-200 bg-red-50">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-red-700">
            <Calendar className="h-5 w-5" />
            Erro ao Carregar Feriados
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-center py-6">
            <p className="text-red-600 mb-4">
              Não foi possível carregar os feriados de {selectedYear}.
            </p>
            <p className="text-sm text-red-500">
              {error || queryError?.message || 'Erro desconhecido'}
            </p>
          </div>
        </CardContent>
      </Card>
    );
  }

  // Renderizar dados
  if (!holidaysData || !holidaysData.holidays) {
    return (
      <Card className="w-full border-dashed border-2 border-gray-300 bg-gray-50">
        <CardContent className="pt-6">
          <div className="text-center py-8">
            <Calendar className="h-12 w-12 text-gray-400 mx-auto mb-4" />
            <h3 className="text-lg font-medium text-gray-900 mb-2">
              Nenhum Dado Disponível
            </h3>
            <p className="text-gray-500">
              Não foi possível carregar os feriados de {selectedYear}.
            </p>
          </div>
        </CardContent>
      </Card>
    );
  }

  const holidays = holidaysData.holidays;
  const totalHolidays = holidays.length;

  return (
    <Card className="w-full">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Calendar className="h-5 w-5" />
          Feriados Nacionais Bancários de {selectedYear}
        </CardTitle>
      </CardHeader>
      <CardContent>
        {/* Informações e estatísticas */}
        <div className="mb-6 p-4 bg-blue-50 border border-blue-200 rounded-lg">
          <div className="flex items-center gap-2 text-blue-800 mb-2">
            <Info className="h-4 w-4" />
            <span className="font-medium">Informações do Ano {selectedYear}</span>
          </div>
          <div className="grid grid-cols-2 md:grid-cols-3 gap-4 text-sm">
            <div>
              <span className="font-medium">Total de Feriados:</span>
              <br />
              <span className="text-blue-600 font-bold">{totalHolidays}</span>
            </div>
            <div>
              <span className="font-medium">Fonte:</span>
              <br />
              <span className="text-blue-600">ANBIMA</span>
            </div>
            <div>
              <span className="font-medium">Última Atualização:</span>
              <br />
              <span className="text-blue-600">
                {holidaysData.cacheInfo?.lastUpdate 
                  ? new Date(holidaysData.cacheInfo.lastUpdate).toLocaleDateString('pt-BR')
                  : 'N/A'
                }
              </span>
            </div>
          </div>
        </div>

        {/* Tabela de feriados */}
        {totalHolidays > 0 ? (
          <div className="overflow-x-auto">
            <table className="w-full border-collapse border border-gray-300">
              <thead>
                <tr className="bg-gray-100">
                  <th className="border border-gray-300 px-4 py-2 text-left font-medium text-gray-700">
                    Data
                  </th>
                  <th className="border border-gray-300 px-4 py-2 text-left font-medium text-gray-700">
                    Feriado
                  </th>
                  <th className="border border-gray-300 px-4 py-2 text-left font-medium text-gray-700">
                    Dia da Semana
                  </th>
                </tr>
              </thead>
              <tbody>
                {holidays.map((holiday, index) => (
                  <tr 
                    key={`${holiday.date}-${index}`}
                    className={index % 2 === 0 ? 'bg-white' : 'bg-gray-50'}
                  >
                    <td className="border border-gray-300 px-4 py-2 font-medium text-gray-900">
                      {holiday.formattedDate}
                    </td>
                    <td className="border border-gray-300 px-4 py-2 text-gray-800">
                      {holiday.name}
                    </td>
                    <td className="border border-gray-300 px-4 py-2 text-gray-600">
                      {holiday.dayOfWeek}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="text-center py-8 text-gray-500">
            Nenhum feriado encontrado para {selectedYear}.
          </div>
        )}

        {/* Footer com informações adicionais */}
        <div className="mt-6 p-4 bg-gray-50 border border-gray-200 rounded-lg">
          <div className="text-center text-sm text-gray-600">
            <p className="mb-2">
              <strong>Fonte:</strong> {holidaysData.source || 'ANBIMA'}
            </p>
            <p>
              Esta ferramenta exibe apenas feriados nacionais bancários oficiais.
            </p>
            <p className="mt-2 text-blue-600">
              🎯 <strong>Ano:</strong> {selectedYear} | <strong>Total:</strong> {totalHolidays} feriados
            </p>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
