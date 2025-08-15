/**
 * This is where you define your tools.
 *
 * Tools are the functions that will be available on your
 * MCP server. They can be called from any other Deco app
 * or from your front-end code via typed RPC. This is the
 * recommended way to build your Web App.
 *
 * @see https://docs.deco.page/en/guides/creating-tools/
 */
import { createPrivateTool, createTool } from "@deco/workers-runtime/mastra";
import { z } from "zod";
import type { Env } from "./main.ts";
import { todosTable } from "./schema.ts";
import { getDb } from "./db.ts";
import { eq } from "drizzle-orm";

// Cache em memória para os feriados
interface HolidayData {
  date: string; // formato ISO YYYY-MM-DD
  name: string;
  year: number;
  dayOfWeek: string;
}

let holidaysCache: HolidayData[] | null = null;
let lastCacheUpdate: number = 0;
const CACHE_TTL = 24 * 60 * 60 * 1000; // 24 horas em millisegundos

/**
 * Função para converter número de série do Excel para Date
 * Baseado na análise: números como 73044, 73009, etc.
 */
function excelSerialNumberToDate(serialNumber: number): Date {
  // Números de série do Excel começam em 1 de janeiro de 1900
  // Mas há um bug conhecido: 1900 é considerado ano bissexto quando não deveria ser
  // Por isso usamos 1899-12-30 como base
  const baseDate = new Date(1899, 11, 30); // 30 de dezembro de 1899
  const millisecondsPerDay = 24 * 60 * 60 * 1000;
  
  // Adicionar os dias do número de série
  const targetDate = new Date(baseDate.getTime() + (serialNumber * millisecondsPerDay));
  
  return targetDate;
}

/**
 * Função para carregar e fazer cache dos feriados da planilha Excel da ANBIMA
 * Baseado na análise real da estrutura: ['Data', 'Dia da Semana', 'Feriado']
 */
async function loadHolidaysCache(): Promise<HolidayData[]> {
  const now = Date.now();
  
  // Verificar se o cache ainda é válido
  if (holidaysCache && (now - lastCacheUpdate) < CACHE_TTL) {
    console.log(`Usando cache existente com ${holidaysCache.length} feriados`);
    return holidaysCache;
  }

  try {
    console.log("=== INICIANDO CARREGAMENTO DE FERIADOS ===");
    
    // URL da planilha Excel da ANBIMA (.xls)
    const url = "https://www.anbima.com.br/feriados/arqs/feriados_nacionais.xls";
    console.log("URL da planilha:", url);
    
    const response = await fetch(url);
    console.log("Status da resposta:", response.status, response.statusText);
    
    if (!response.ok) {
      throw new Error(`Falha ao baixar planilha da ANBIMA: ${response.status} ${response.statusText}`);
    }

    const arrayBuffer = await response.arrayBuffer();
    console.log("Tamanho do arquivo baixado:", arrayBuffer.byteLength, "bytes");
    
    // Importar dinamicamente a biblioteca xlsx
    console.log("Importando biblioteca xlsx...");
    const XLSX = await import('xlsx');
    console.log("Biblioteca xlsx importada com sucesso");
    
    // Ler o workbook com type 'array' (funcionou na análise)
    console.log("Lendo workbook com type 'array'...");
    const workbook = XLSX.read(arrayBuffer, { type: 'array' });
    console.log("Workbook lido com sucesso");
    console.log("Planilhas encontradas:", workbook.SheetNames);
    
    // Pegar a planilha "Feriados" (identificada na análise)
    const sheetName = "Feriados";
    const worksheet = workbook.Sheets[sheetName];
    
    if (!worksheet) {
      throw new Error(`Planilha '${sheetName}' não encontrada`);
    }
    
    console.log("Planilha ativa:", sheetName);
    console.log("Range da planilha:", worksheet['!ref']);
    
    // Converter para JSON com header 1 (array) - baseado na análise real
    console.log("Convertendo planilha para JSON com header 1...");
    const jsonData = XLSX.utils.sheet_to_json(worksheet, { header: 1 });
    console.log("Total de linhas:", jsonData.length);
    
    if (jsonData.length === 0) {
      throw new Error("Planilha vazia ou sem dados");
    }
    
    // Mostrar estrutura das primeiras linhas para confirmar
    console.log("Estrutura das primeiras 5 linhas:");
    for (let i = 0; i < Math.min(5, jsonData.length); i++) {
      console.log(`  Linha ${i}:`, JSON.stringify(jsonData[i]));
    }
    
    // Testar conversão de alguns números Excel para datas
    console.log("\n=== TESTANDO CONVERSÕES DE NÚMEROS EXCEL ===");
    const testNumbers = [73044, 73009, 73004]; // Números vistos nos logs
    testNumbers.forEach(num => {
      const testDate = excelSerialNumberToDate(num);
      console.log(`  ${num} -> ${testDate.toISOString()} -> ${testDate.toISOString().split('T')[0]}`);
    });
    console.log("=== FIM DOS TESTES ===\n");
    
    // Processar as linhas para extrair feriados
    const holidays: HolidayData[] = [];
    
    // Contadores para debug
    let numericDates = 0;
    let dateObjects = 0;
    let stringDates = 0;
    let otherTypes = 0;
    
    // Pular a primeira linha (cabeçalho: ["Data", "Dia da Semana", "Feriado"])
    for (let i = 1; i < jsonData.length; i++) {
      const row = jsonData[i] as any[];
      
      if (row && row.length >= 3) {
        try {
          const dateCell = row[0];
          const dayOfWeek = row[1] || '';
          const holidayName = row[2];
          
          // Contar tipos de dados
          if (typeof dateCell === 'number') {
            numericDates++;
          } else if (dateCell instanceof Date) {
            dateObjects++;
          } else if (typeof dateCell === 'string') {
            stringDates++;
          } else {
            otherTypes++;
          }
          
          // DEBUG: Mostrar o que estamos processando
          console.log(`Linha ${i}: Processando - Data: ${dateCell} (tipo: ${typeof dateCell}), Dia: ${dayOfWeek}, Feriado: ${holidayName}`);
          
          if (dateCell && holidayName) {
            let date: Date;
            
            // CORREÇÃO: As datas estão vindo como números de série do Excel
            if (typeof dateCell === 'number') {
              // Número de série do Excel - converter para data
              console.log(`Linha ${i}: Convertendo número Excel ${dateCell} para data`);
              date = excelSerialNumberToDate(dateCell);
              console.log(`Linha ${i}: Data convertida: ${date.toISOString()}`);
              
              // Log das primeiras conversões para debug
              if (i <= 5) {
                console.log(`  Exemplo conversão: ${dateCell} -> ${date.toISOString()} -> ${date.toISOString().split('T')[0]}`);
                console.log(`  Data validada: ${date instanceof Date}, isValid: ${!isNaN(date.getTime())}`);
              }
            } else if (dateCell instanceof Date) {
              // Se já for Date (não esperado, mas por segurança)
              date = dateCell;
              console.log(`Linha ${i}: Data já é Date: ${date.toISOString()}`);
            } else if (typeof dateCell === 'string') {
              // Se for string, tentar parse
              date = new Date(dateCell);
              console.log(`Linha ${i}: Data convertida de string: ${dateCell} -> ${date.toISOString()}`);
            } else {
              // Tentar converter para Date de qualquer forma
              date = new Date(dateCell);
              console.log(`Linha ${i}: Data convertida genérica: ${dateCell} -> ${date.toISOString()}`);
            }
            
            // Validar se a data é válida - CORREÇÃO: verificar se é Date válido
            if (date instanceof Date && !isNaN(date.getTime())) {
              const dateISO = date.toISOString().split('T')[0];
              const year = date.getFullYear();
              
              const holiday: HolidayData = {
                date: dateISO,
                name: String(holidayName).trim(),
                year,
                dayOfWeek: String(dayOfWeek).trim()
              };
              
              holidays.push(holiday);
              
              // Log das primeiras linhas para debug
              if (i <= 5) {
                console.log(`Linha ${i}: Feriado válido criado: ${holiday.date} - ${holiday.name}`);
              }
            } else {
              console.warn(`Linha ${i}: Data inválida ou não é Date: ${dateCell} (tipo: ${typeof dateCell})`);
              console.warn(`Linha ${i}: Date criado: ${date} (tipo: ${typeof date})`);
            }
          } else {
            console.warn(`Linha ${i}: Células vazias - Data: ${dateCell}, Feriado: ${holidayName}`);
          }
        } catch (dateError) {
          console.warn(`Linha ${i}: Erro ao processar:`, dateError);
          console.warn(`Linha ${i}: Conteúdo da linha:`, JSON.stringify(row));
        }
      } else {
        console.warn(`Linha ${i}: Linha inválida - comprimento: ${row?.length}`);
      }
    }
    
    if (holidays.length === 0) {
      throw new Error("Nenhum feriado foi extraído da planilha");
    }
    
    // Atualizar cache
    holidaysCache = holidays;
    lastCacheUpdate = now;
    
    console.log(`=== CACHE ATUALIZADO COM SUCESSO ===`);
    console.log(`Total de feriados: ${holidays.length}`);
    console.log(`Linhas processadas: ${jsonData.length - 1} (excluindo cabeçalho)`);
    console.log(`Distribuição de tipos de data:`);
    console.log(`  - Números Excel: ${numericDates}`);
    console.log(`  - Objetos Date: ${dateObjects}`);
    console.log(`  - Strings: ${stringDates}`);
    console.log(`  - Outros tipos: ${otherTypes}`);
    console.log(`Última atualização: ${new Date(lastCacheUpdate).toISOString()}`);
    
    // Log de alguns feriados para debug
    console.log('Exemplos de feriados carregados:');
    holidays.slice(0, 10).forEach((h, index) => {
      console.log(`  ${index + 1}. ${h.date} (${h.year}) - ${h.dayOfWeek}: ${h.name}`);
    });
    
    return holidays;
    
  } catch (error) {
    console.error("=== ERRO CRÍTICO NO CARREGAMENTO ===");
    console.error("Erro completo:", error);
    console.error("Stack trace:", error instanceof Error ? error.stack : 'N/A');
    
    // Se falhar, retornar cache anterior se disponível
    if (holidaysCache) {
      console.log("Usando cache anterior devido ao erro");
      return holidaysCache;
    }
    
    throw new Error(`Falha ao carregar dados de feriados da ANBIMA: ${error instanceof Error ? error.message : String(error)}`);
  }
}

/**
 * Função auxiliar para normalizar nomes de feriados para busca flexível
 */
function normalizeHolidayName(name: string): string {
  return name
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '') // Remove acentos
    .replace(/[^\w\s]/g, ' ') // Remove pontuação
    .replace(/\s+/g, ' ') // Normaliza espaços
    .trim();
}

/**
 * `createPrivateTool` is a wrapper around `createTool` that
 * will call `env.DECO_CHAT_REQUEST_CONTEXT.ensureAuthenticated`
 * before executing the tool.
 *
 * It automatically returns a 401 error if valid user credentials
 * are not present in the request. You can also call it manually
 * to get the user object.
 */
export const createGetUserTool = (env: Env) =>
  createPrivateTool({
    id: "GET_USER",
    description: "Get the current logged in user",
    inputSchema: z.object({}),
    outputSchema: z.object({
      id: z.string(),
      name: z.string().nullable(),
      avatar: z.string().nullable(),
      email: z.string(),
    }),
    execute: async () => {
      const user = env.DECO_CHAT_REQUEST_CONTEXT.ensureAuthenticated();

      if (!user) {
        throw new Error("User not found");
      }

      return {
        id: user.id,
        name: user.user_metadata.full_name,
        avatar: user.user_metadata.avatar_url,
        email: user.email,
      };
    },
  });

/**
 * This tool is declared as public and can be executed by anyone
 * that has access to your MCP server.
 */
export const createListTodosTool = (env: Env) =>
  createTool({
    id: "LIST_TODOS",
    description: "List all todos",
    inputSchema: z.object({}),
    outputSchema: z.object({
      todos: z.array(
        z.object({
          id: z.number(),
          title: z.string().nullable(),
          completed: z.boolean(),
        }),
      ),
    }),
    execute: async () => {
      const db = await getDb(env);
      const todos = await db.select().from(todosTable);
      return {
        todos: todos.map((todo) => ({
          ...todo,
          completed: todo.completed === 1,
        })),
      };
    },
  });

const TODO_GENERATION_SCHEMA = {
  type: "object",
  properties: {
    title: {
      type: "string",
      description: "The title of the todo",
    },
  },
  required: ["title"],
};

export const createGenerateTodoWithAITool = (env: Env) =>
  createPrivateTool({
    id: "GENERATE_TODO_WITH_AI",
    description: "Generate a todo with AI",
    inputSchema: z.object({}),
    outputSchema: z.object({
      todo: z.object({
        id: z.number(),
        title: z.string().nullable(),
        completed: z.boolean(),
      }),
    }),
    execute: async () => {
      const db = await getDb(env);
      const generatedTodo = await env.DECO_CHAT_WORKSPACE_API
        .AI_GENERATE_OBJECT({
          model: "openai:gpt-4.1-mini",
          messages: [
            {
              role: "user",
              content:
                "Generate a funny TODO title that i can add to my TODO list! Keep it short and sweet, a maximum of 10 words.",
            },
          ],
          temperature: 0.9,
          schema: TODO_GENERATION_SCHEMA,
        });

      const generatedTodoTitle = String(generatedTodo.object?.title);

      if (!generatedTodoTitle) {
        throw new Error("Failed to generate todo");
      }

      const todo = await db.insert(todosTable).values({
        title: generatedTodoTitle,
        completed: 0,
      }).returning({ id: todosTable.id });

      return {
        todo: {
          id: todo[0].id,
          title: generatedTodoTitle,
          completed: false,
        },
      };
    },
  });

export const createToggleTodoTool = (env: Env) =>
  createPrivateTool({
    id: "TOGGLE_TODO",
    description: "Toggle a todo's completion status",
    inputSchema: z.object({
      id: z.number(),
    }),
    outputSchema: z.object({
      todo: z.object({
        id: z.number(),
        title: z.string().nullable(),
        completed: z.boolean(),
      }),
    }),
    execute: async ({ context }) => {
      const db = await getDb(env);

      // First get the current todo
      const currentTodo = await db.select().from(todosTable).where(
        eq(todosTable.id, context.id),
      ).limit(1);

      if (currentTodo.length === 0) {
        throw new Error("Todo not found");
      }

      // Toggle the completed status
      const newCompletedStatus = currentTodo[0].completed === 1 ? 0 : 1;

      const updatedTodo = await db.update(todosTable)
        .set({ completed: newCompletedStatus })
        .where(eq(todosTable.id, context.id))
        .returning();

      return {
        todo: {
          id: updatedTodo[0].id,
          title: updatedTodo[0].title,
          completed: updatedTodo[0].completed === 1,
        },
      };
    },
  });

export const createDeleteTodoTool = (env: Env) =>
  createPrivateTool({
    id: "DELETE_TODO",
    description: "Delete a todo",
    inputSchema: z.object({
      id: z.number(),
    }),
    outputSchema: z.object({
      success: z.boolean(),
      deletedId: z.number(),
    }),
    execute: async ({ context }) => {
      const db = await getDb(env);

      // First check if the todo exists
      const existingTodo = await db.select().from(todosTable).where(
        eq(todosTable.id, context.id),
      ).limit(1);

      if (existingTodo.length === 0) {
        throw new Error("Todo not found");
      }

      // Delete the todo
      await db.delete(todosTable).where(eq(todosTable.id, context.id));

      return {
        success: true,
        deletedId: context.id,
      };
    },
  });

/**
 * Ferramenta para verificar se uma data específica é um feriado bancário
 * Usa dados da planilha Excel da ANBIMA com cache em memória
 */
export const createIsBankHolidayTool = (env: Env) =>
  createTool({
    id: "IS_BANK_HOLIDAY",
    description: "Verifica se uma data específica é um feriado bancário no Brasil usando dados da ANBIMA",
    inputSchema: z.object({
      date: z.string().regex(/^\d{2}\/\d{2}\/\d{4}$/, "Data deve estar no formato DD/MM/YYYY"),
    }),
    outputSchema: z.object({
      isHoliday: z.boolean(),
      holidayName: z.string().nullable(),
      source: z.string(),
      year: z.number(),
      cacheInfo: z.object({
        totalHolidays: z.number(),
        lastUpdate: z.string(),
      }),
    }),
    execute: async ({ context }) => {
      try {
        console.log("=== IS_BANK_HOLIDAY EXECUTANDO ===");
        const { date } = context;
        console.log("Data de entrada:", date);
        
        const [day, month, year] = date.split('/').map(Number);
        console.log("Data parseada:", { day, month, year });
        
        if (!day || !month || !year) {
          throw new Error("Data inválida");
        }

        // Carregar cache de feriados
        console.log("Carregando cache de feriados...");
        const holidays = await loadHolidaysCache();
        
        if (holidays.length === 0) {
          throw new Error("Cache de feriados vazio - falha no carregamento");
        }
        
        console.log(`Cache carregado com ${holidays.length} feriados`);
        
        // Converter data de entrada para formato ISO
        const targetDate = new Date(year, month - 1, day);
        const targetDateISO = targetDate.toISOString().split('T')[0];
        console.log("Data de busca (ISO):", targetDateISO);
        
        // Buscar feriado no cache
        const foundHoliday = holidays.find(holiday => 
          holiday.date === targetDateISO
        );
        
        console.log("Feriado encontrado:", foundHoliday);

        return {
          isHoliday: !!foundHoliday,
          holidayName: foundHoliday?.name || null,
          source: "ANBIMA - Associação Brasileira das Entidades dos Mercados Financeiro e de Capitais",
          year,
          cacheInfo: {
            totalHolidays: holidays.length,
            lastUpdate: new Date(lastCacheUpdate).toISOString(),
          },
        };
      } catch (error) {
        console.error("=== ERRO EM IS_BANK_HOLIDAY ===");
        console.error("Erro completo:", error);
        throw new Error(`Erro ao verificar feriado bancário: ${error instanceof Error ? error.message : String(error)}`);
      }
    },
  });

/**
 * Ferramenta para encontrar datas de um feriado específico em um ano
 * Usa dados da planilha Excel da ANBIMA com cache em memória
 */
export const createBankHolidayDateTool = (env: Env) =>
  createTool({
    id: "BANK_HOLIDAY_DATE",
    description: "Encontra as datas de um feriado específico em um ano usando dados da ANBIMA",
    inputSchema: z.object({
      year: z.number().min(2000).max(2099),
      holidayName: z.string().min(1, "Nome do feriado é obrigatório"),
    }),
    outputSchema: z.object({
      dates: z.array(z.string()),
      holidayName: z.string(),
      year: z.number(),
      source: z.string(),
      totalDates: z.number(),
      cacheInfo: z.object({
        totalHolidays: z.number(),
        lastUpdate: z.string(),
      }),
    }),
    execute: async ({ context }) => {
      try {
        console.log("=== BANK_HOLIDAY_DATE EXECUTANDO ===");
        const { year, holidayName } = context;
        console.log("Parâmetros:", { year, holidayName });
        
        // Carregar cache de feriados
        console.log("Carregando cache de feriados...");
        const holidays = await loadHolidaysCache();
        
        if (holidays.length === 0) {
          throw new Error("Cache de feriados vazio - falha no carregamento");
        }
        
        console.log(`Cache carregado com ${holidays.length} feriados`);
        
        // Filtrar feriados do ano específico
        const yearHolidays = holidays.filter(holiday => holiday.year === year);
        console.log(`Feriados do ano ${year}: ${yearHolidays.length}`);
        
        // Normalizar o nome do feriado para busca flexível
        const normalizedSearchName = normalizeHolidayName(holidayName);
        console.log("Nome normalizado para busca:", normalizedSearchName);
        
        // Buscar feriados que correspondam ao nome fornecido
        const matchingHolidays = yearHolidays.filter(holiday => {
          const normalizedHolidayName = normalizeHolidayName(holiday.name);
          return normalizedHolidayName.includes(normalizedSearchName) || 
                 normalizedSearchName.includes(normalizedHolidayName);
        });

        console.log(`Feriados encontrados: ${matchingHolidays.length}`);
        if (matchingHolidays.length > 0) {
          matchingHolidays.forEach(h => {
            console.log(`  ${h.date}: ${h.name}`);
          });
        }

        return {
          dates: matchingHolidays.map(h => h.date),
          holidayName: holidayName,
          year,
          source: "ANBIMA - Associação Brasileira das Entidades dos Mercados Financeiro e de Capitais",
          totalDates: matchingHolidays.length,
          cacheInfo: {
            totalHolidays: holidays.length,
            lastUpdate: new Date(lastCacheUpdate).toISOString(),
          },
        };
      } catch (error) {
        console.error("=== ERRO EM BANK_HOLIDAY_DATE ===");
        console.error("Erro completo:", error);
        throw new Error(`Erro ao buscar datas do feriado: ${error instanceof Error ? error.message : String(error)}`);
      }
    },
  });

/**
 * Ferramenta para obter todos os feriados de um ano específico
 * Usa dados da planilha Excel da ANBIMA com cache em memória
 * Baseada nas tools IS_BANK_HOLIDAY e BANK_HOLIDAY_DATE que funcionam perfeitamente
 */
export const createGetAllHolidaysForYearTool = (env: Env) =>
  createTool({
    id: "GET_ALL_HOLIDAYS_FOR_YEAR",
    description: "Retorna todos os feriados bancários de um ano específico usando dados da ANBIMA",
    inputSchema: z.object({
      year: z.number().min(2000).max(2099, "Ano deve estar entre 2000 e 2099"),
    }),
    outputSchema: z.object({
      success: z.boolean(),
      year: z.number(),
      holidays: z.array(z.object({
        date: z.string(),
        name: z.string(),
        dayOfWeek: z.string(),
        formattedDate: z.string(), // formato DD/MM/YYYY para exibição
      })),
      totalHolidays: z.number(),
      source: z.string(),
      cacheInfo: z.object({
        totalHolidays: z.number(),
        lastUpdate: z.string(),
      }),
    }),
    execute: async ({ context }) => {
      try {
        console.log("=== GET_ALL_HOLIDAYS_FOR_YEAR EXECUTANDO ===");
        const { year } = context;
        console.log("Ano solicitado:", year);
        
        // Carregar cache de feriados
        console.log("Carregando cache de feriados...");
        const holidays = await loadHolidaysCache();
        
        if (holidays.length === 0) {
          throw new Error("Cache de feriados vazio - falha no carregamento");
        }
        
        console.log(`Cache carregado com ${holidays.length} feriados`);
        
        // Filtrar feriados do ano específico
        const yearHolidays = holidays.filter(holiday => holiday.year === year);
        console.log(`Feriados encontrados para ${year}: ${yearHolidays.length}`);
        
        if (yearHolidays.length === 0) {
          console.log(`Nenhum feriado encontrado para o ano ${year}`);
          return {
            success: true,
            year,
            holidays: [],
            totalHolidays: 0,
            source: "ANBIMA - Associação Brasileira das Entidades dos Mercados Financeiro e de Capitais",
            cacheInfo: {
              totalHolidays: holidays.length,
              lastUpdate: new Date(lastCacheUpdate).toISOString(),
            },
          };
        }
        
        // Formatar feriados para retorno
        const formattedHolidays = yearHolidays.map(holiday => {
          // Converter data ISO para formato DD/MM/YYYY
          const [year, month, day] = holiday.date.split('-');
          const formattedDate = `${day}/${month}/${year}`;
          
          return {
            date: holiday.date,
            name: holiday.name,
            dayOfWeek: holiday.dayOfWeek,
            formattedDate,
          };
        });
        
        // Ordenar por data
        formattedHolidays.sort((a, b) => a.date.localeCompare(b.date));
        
        console.log(`Feriados formatados e ordenados: ${formattedHolidays.length}`);
        
        // Log de alguns feriados para debug
        if (formattedHolidays.length > 0) {
          console.log('Primeiros feriados encontrados:');
          formattedHolidays.slice(0, 5).forEach((h, index) => {
            console.log(`  ${index + 1}. ${h.formattedDate} (${h.dayOfWeek}): ${h.name}`);
          });
          
          if (formattedHolidays.length > 5) {
            console.log(`  ... e mais ${formattedHolidays.length - 5} feriados`);
          }
        }
        
        return {
          success: true,
          year,
          holidays: formattedHolidays,
          totalHolidays: formattedHolidays.length,
          source: "ANBIMA - Associação Brasileira das Entidades dos Mercados Financeiro e de Capitais",
          cacheInfo: {
            totalHolidays: holidays.length,
            lastUpdate: new Date(lastCacheUpdate).toISOString(),
          },
        };
      } catch (error) {
        console.error("=== ERRO EM GET_ALL_HOLIDAYS_FOR_YEAR ===");
        console.error("Erro completo:", error);
        throw new Error(`Erro ao buscar feriados do ano: ${error instanceof Error ? error.message : String(error)}`);
      }
    },
  });

export const tools = [
  createGetUserTool,
  createListTodosTool,
  createGenerateTodoWithAITool,
  createToggleTodoTool,
  createDeleteTodoTool,
  createIsBankHolidayTool,
  createBankHolidayDateTool,
  createGetAllHolidaysForYearTool,
];
