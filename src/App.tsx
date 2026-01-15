import './App.css';

import { useRef, useState } from 'react';
import { GoogleGenAI } from '@google/genai';
import Markdown from 'react-markdown';
import { pastDaysDates } from './utils/dates';


function App() {
  const ref = useRef<HTMLInputElement>(null);
  const [tickers, setTickers] = useState<string[]>([]);
  const [report, setReport] = useState<string | null>(null);
  const [loadingStage, setLoadingStage] = useState<'mild' | 'loading' | 'generating'>('mild');
  const gemini = new GoogleGenAI({
    apiKey: process.env.REACT_APP_GEMINI_API_KEY,
  });

  const addTicker = () => {
    if(ref.current === null || ref.current.value === '' || tickers.length === 3) return;

    const value = ref.current.value;
    setTickers((prev) => [...prev, value.toLocaleUpperCase()]);
    ref.current.value = '';
  }

  const fetchPolygonStocksData = async () => {
    setReport(null);
    setLoadingStage('loading');

    const [from , to] = pastDaysDates(3);
    const response = await Promise.all(tickers.map(async (ticker) => {
      const res = await fetch(`https://api.polygon.io/v2/aggs/ticker/${ticker}/range/1/day/${from}/${to}?adjusted=true&sort=asc&limit=3&apiKey=${process.env.REACT_APP_POLYGON_API_KEY}`);
      const data = await res.text();
      return data;
    }));

    generateReports(response.join(" \n "));
  }

  const generateReports = async (data: string) => {
    setLoadingStage('generating');
    const response = await gemini.models.generateContent({
      model: "gemini-2.5-flash",
      config: {
        systemInstruction: "You are a trading guru. Given data on share prices over the past 3 days, write a report of no more than 150 words describing the stocks performance and recommending whether to buy, hold or sell, generated report should be in markdown format.",
        // frequencyPenalty: 1,
        // presencePenalty: 1,
        // temperature: 0.2,
        // stopSequences: ['4.', '4-'],
      },
      contents: data,
    });
    response.text && setReport(response.text);
    setLoadingStage('mild');
  }

  return (
    <div className='flex flex-col items-center min-hscreen'>
      <header className='w-full flex flex-col gap-5 p-5 items-center justify-center bg-black text-white'>
        <img src="financial-profit.png" width={80} height={80} alt="Dodgy Dave's Stock Predictions"/>
        <h1 className='text-[45px]'>Dodgy Dave's Stock Predictions</h1>
      </header>
      <div className='flex flex-col gap-9 items-center mt-10'>
        <section className='text-[20px]'>
          Add up to 3 stock tickers below to get a super accurate stock predictions report 👇
        </section>
        {/* input */}
        <div className='flex flex-row'>
          <input
          ref={ref}
          className='border-2 border-black p-3 w-[300px]' 
          type="text" 
          placeholder="MFST" 
          />
          <button
          disabled={tickers.length === 3}
          className={`flex items-center justify-center w-[80px] border-2 border-black border-l-0 text-[50px] font-medium ${tickers.length === 3 ? 'bg-gray-300 cursor-not-allowed' : 'hover:bg-amber-400'}`}
          onClick={addTicker}
          >+</button>
        </div>
        {/* list */}
        <section className='text-lg font-bold text-amber-400'>
          {tickers.length === 0 
          ? <p>Your tickers will appear here...</p> 
          : (
            <div className='flex flex-row gap-5'>
              {tickers?.map((ticket, index) => (
                <div key={index} className='text-[20px] border-2 border-black px-3'>{ticket}</div>
              ))}
            </div>
            )
          }
        </section>
        {/* generate report */}
          { loadingStage === 'mild' ?  <button 
          className='bg-amber-400 border-2 border-black px-5 py-2 text-[20px] font-bold'
          onClick={fetchPolygonStocksData}>
            Generate Report
          </button> : loadingStage === 'loading' ? 
          <div className='text-[20px] font-bold'>Fetching stock data...</div> :
          <div className='text-[20px] font-bold'>Generating report...</div>
        }
        {/* report */}
        <div className='w-[600px] border-2 border-black p-5 m-10 min-h-[200px]'>
          {report === null ? <p className='text-gray-400'>Your report will appear here...</p> : <Markdown>{report}</Markdown>}
        </div>
      </div>
    </div>
  )
}

export default App;
