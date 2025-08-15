import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from './ui/card';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { Calendar, Search, CheckCircle, XCircle, AlertCircle } from 'lucide-react';
import { useIsBankHoliday } from '../lib/hooks';

interface IsBankHolidayResponse {
  isHoliday: boolean;
  holidayName: string | null;
  source: string;
  year: number;
  cacheInfo: {
    totalHolidays: number;
    lastUpdate: string;
  };
}

interface DateCheckerProps {
  onDateChecked: (date: string, isHoliday: boolean, holidayName?: string) => void;
}

export function DateChecker({ onDateChecked }: DateCheckerProps) {
  const [inputDate, setInputDate] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);
  const [result, setResult] = useState<{
    date: string;
    isHoliday: boolean;
    holidayName?: string;
    success: boolean;
    error?: string;
    year?: number;
  } | null>(null);

  const isBankHolidayMutation = useIsBankHoliday();

  const handleCheckDate = async () => {
    if (!inputDate.trim()) return;

    console.log('🚀 === INICIANDO VERIFICAÇÃO DE DATA ===');
    console.log('📅 Data de entrada:', inputDate);
    
    setIsProcessing(true);
    setResult(null);
    
    try {
      // Validar formato DD/MM/YYYY
      const dateRegex = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/;
      const match = inputDate.match(dateRegex);
      
      if (!match) {
        throw new Error('Formato de data inválido. Use DD/MM/AAAA');
      }
      
      const [, day, month, year] = match;
      const dayNum = parseInt(day, 10);
      const monthNum = parseInt(month, 10);
      const yearNum = parseInt(year, 10);
      
      // Validações básicas
      if (dayNum < 1 || dayNum > 31 || monthNum < 1 || monthNum > 12 || yearNum < 2000 || yearNum > 2099) {
        throw new Error('Data inválida. Verifique dia, mês e ano.');
      }
      
      console.log('✅ Validação de formato OK:', { 
        input: inputDate, 
        parsed: { day: dayNum, month: monthNum, year: yearNum }
      });

      // Chamar a tool IS_BANK_HOLIDAY
      console.log('🔧 Chamando tool IS_BANK_HOLIDAY com data:', inputDate);
      
      const toolResult = await isBankHolidayMutation.mutateAsync(inputDate);
      console.log('📊 Resposta bruta da tool:', toolResult);
      
      // Converter para o formato esperado
      const response = toolResult as IsBankHolidayResponse;
      console.log('🔄 Resposta convertida:', response);
      
      if (response && response.isHoliday !== undefined) {
        const finalResult = {
          date: inputDate,
          isHoliday: response.isHoliday,
          holidayName: response.holidayName || undefined,
          success: true,
          error: undefined,
          year: response.year
        };
        
        console.log('✅ Resultado final processado:', finalResult);
        setResult(finalResult);
        onDateChecked(inputDate, finalResult.isHoliday, finalResult.holidayName);
        
      } else {
        console.error('❌ Resposta da tool não tem formato esperado:', response);
        throw new Error('Resposta inválida da tool');
      }
      
    } catch (error) {
      console.error('❌ Erro durante verificação:', error);
      
      const errorResult = {
        date: inputDate,
        isHoliday: false,
        holidayName: undefined,
        success: false,
        error: error instanceof Error ? error.message : 'Erro desconhecido'
      };
      
      setResult(errorResult);
    } finally {
      setIsProcessing(false);
      console.log('🏁 === VERIFICAÇÃO FINALIZADA ===');
    }
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      handleCheckDate();
    }
  };

  return (
    <Card className="w-full">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Calendar className="h-5 w-5" />
          Verificar se é Feriado
        </CardTitle>
      </CardHeader>
      <CardContent>
        {/* Campo de data */}
        <div className="space-y-4">
          <div>
            <label htmlFor="date-input" className="block text-sm font-medium text-gray-700 mb-2">
              Digite uma data (formato DD/MM/AAAA):
            </label>
            <div className="flex gap-2">
              <Input
                id="date-input"
                type="text"
                value={inputDate}
                onChange={(e) => setInputDate(e.target.value)}
                onKeyPress={handleKeyPress}
                placeholder="Ex: 02/05/2027"
                className="flex-1"
                maxLength={10}
              />
              <Button 
                onClick={handleCheckDate}
                disabled={isProcessing || !inputDate.trim()}
                className="bg-blue-500 hover:bg-blue-600"
              >
                {isProcessing ? (
                  <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white" />
                ) : (
                  <Search className="h-4 w-4" />
                )}
              </Button>
            </div>
            <p className="text-xs text-gray-500 mt-1">
              Formato: DD/MM/AAAA (ex: 25/12/2027)
            </p>
          </div>

          {/* Resultado da verificação */}
          {result && (
            <div className={`p-4 rounded-lg border ${
              result.success 
                ? (result.isHoliday 
                    ? 'bg-green-50 border-green-200' 
                    : 'bg-gray-50 border-gray-200')
                : 'bg-red-50 border-red-200'
            }`}>
              <div className="flex items-start gap-3">
                {result.success ? (
                  result.isHoliday ? (
                    <CheckCircle className="h-6 w-6 text-green-600 mt-0.5 flex-shrink-0" />
                  ) : (
                    <XCircle className="h-6 w-6 text-gray-600 mt-0.5 flex-shrink-0" />
                  )
                ) : (
                  <AlertCircle className="h-6 w-6 text-red-600 mt-0.5 flex-shrink-0" />
                )}
                
                <div className="flex-1">
                  {result.success ? (
                    <>
                      <p className={`font-medium text-lg ${
                        result.isHoliday ? 'text-green-800' : 'text-gray-800'
                      }`}>
                        {result.isHoliday 
                          ? `✅ SIM! O dia ${result.date} É feriado`
                          : `❌ NÃO! O dia ${result.date} NÃO é feriado`
                        }
                      </p>
                      
                      {result.isHoliday && result.holidayName && (
                        <div className="mt-2 p-3 bg-green-100 border border-green-200 rounded-lg">
                          <p className="text-green-800 font-medium">
                            <strong>Feriado:</strong> {result.holidayName}
                          </p>
                        </div>
                      )}
                      
                      {/* Informações adicionais da tool */}
                      <div className="mt-2 p-2 bg-blue-50 border border-blue-200 rounded text-xs text-blue-700">
                        <p><strong>Fonte:</strong> ANBIMA</p>
                        <p><strong>Ano:</strong> {result.year || 'N/A'}</p>
                      </div>
                    </>
                  ) : (
                    <div>
                      <p className="text-red-800 font-medium">
                        ❌ Erro ao verificar a data
                      </p>
                      <p className="text-sm text-red-600 mt-1">
                        {result.error || 'Não foi possível verificar se é feriado. Tente novamente.'}
                      </p>
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
