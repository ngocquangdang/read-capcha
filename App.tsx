import React, { useState, useCallback, useEffect } from 'react';
import { solveCaptcha } from './services/geminiService';
import { BrainCircuitIcon, LinkIcon, ClipboardIcon, CheckIcon } from './components/Icon';

const App: React.FC = () => {
    const [imageUrl, setImageUrl] = useState<string>('');
    const [captchaText, setCaptchaText] = useState<string>('');
    const [displayImageUrl, setDisplayImageUrl] = useState<string>('');
    const [isLoading, setIsLoading] = useState<boolean>(false);
    const [error, setError] = useState<string | null>(null);
    const [isCopied, setIsCopied] = useState<boolean>(false);
    const [isRawMode, setIsRawMode] = useState<boolean>(false);

    const handleSolve = useCallback(async (urlToSolve: string) => {
        if (!urlToSolve.trim()) {
            setError('Please enter an image URL.');
            return;
        }

        setIsLoading(true);
        setError(null);
        setCaptchaText('');
        setDisplayImageUrl(urlToSolve);
        setIsCopied(false);

        try {
            const text = await solveCaptcha(urlToSolve);
            setCaptchaText(text);
        } catch (err) {
            if (err instanceof Error) {
                setError(err.message);
            } else {
                setError('An unknown error occurred.');
            }
            setDisplayImageUrl('');
        } finally {
            setIsLoading(false);
        }
    }, []); // Dependencies are stable state setters

    useEffect(() => {
        const urlParams = new URLSearchParams(window.location.search);
        const imageUrlFromQuery = urlParams.get('imageUrl');
        const rawModeFromQuery = urlParams.get('raw') === 'true';

        if (imageUrlFromQuery) {
            if (rawModeFromQuery) {
                setIsRawMode(true);
            }
            setImageUrl(imageUrlFromQuery);
            handleSolve(imageUrlFromQuery);
        }
    }, [handleSolve]);


    const handleCopyToClipboard = () => {
        if (captchaText) {
            navigator.clipboard.writeText(captchaText);
            setIsCopied(true);
            setTimeout(() => setIsCopied(false), 2000);
        }
    };
    
    const exampleUrls = [
      'https://i.ibb.co/jZn50g4/captcha-1.png',
      'https://i.ibb.co/3k5fC9j/captcha-2.png',
      'https://i.ibb.co/f4D7Nsp/captcha-3.png'
    ];

    if (isRawMode) {
        // Effect to manage body class for a plain text look
        useEffect(() => {
            document.body.className = 'bg-white text-black font-mono';
            return () => { // Cleanup on unmount
                document.body.className = 'bg-gray-900';
            };
        }, []);

        let output = '';
        if (isLoading) {
            // Render nothing while loading for easier scripting
        } else if (error) {
            output = `Error: ${error}`;
        } else {
            // This covers both a successful result and an empty result from the API
            output = captchaText;
        }
        
        // Render plain text, suitable for scraping or API-like usage.
        return <pre style={{ whiteSpace: 'pre-wrap', wordBreak: 'break-all', padding: '1em' }}>{output}</pre>;
    }


    return (
        <div className="min-h-screen bg-gray-900 text-gray-100 flex flex-col items-center justify-center p-4 font-sans">
            <div className="w-full max-w-2xl mx-auto">
                <header className="text-center mb-8">
                    <div className="flex justify-center items-center gap-4 mb-3">
                        <BrainCircuitIcon className="w-12 h-12 text-cyan-400" />
                        <h1 className="text-4xl md:text-5xl font-bold text-white tracking-tight">
                            AI CAPTCHA Solver
                        </h1>
                    </div>
                    <p className="text-lg text-gray-400">
                        Enter an image URL to read CAPTCHA text using Gemini.
                    </p>
                </header>

                <main className="bg-gray-800 border border-gray-700 rounded-2xl shadow-2xl shadow-cyan-500/10 p-6 md:p-8 space-y-6">
                    <div className="space-y-3">
                        <label htmlFor="imageUrl" className="font-semibold text-gray-300">
                            CAPTCHA Image URL
                        </label>
                        <div className="flex items-center bg-gray-900 border border-gray-600 rounded-lg focus-within:ring-2 focus-within:ring-cyan-500 transition-all">
                           <LinkIcon className="w-5 h-5 ml-4 text-gray-500 flex-shrink-0" />
                            <input
                                id="imageUrl"
                                type="text"
                                value={imageUrl}
                                onChange={(e) => setImageUrl(e.target.value)}
                                placeholder="https://example.com/captcha.png"
                                className="w-full p-3 bg-transparent text-gray-100 placeholder-gray-500 focus:outline-none"
                                disabled={isLoading}
                                onKeyDown={(e) => e.key === 'Enter' && handleSolve(imageUrl)}
                            />
                        </div>
                        <div className="text-xs text-gray-500 flex items-center gap-2">
                          Try one: 
                          {exampleUrls.map((url, index) => (
                              <button key={index} onClick={() => { setImageUrl(url); handleSolve(url);}} className="underline hover:text-cyan-400 focus:outline-none focus:text-cyan-400 transition-colors">
                                Ex {index + 1}
                              </button>
                          ))}
                        </div>
                    </div>

                    <button
                        onClick={() => handleSolve(imageUrl)}
                        disabled={isLoading || !imageUrl}
                        className="w-full flex items-center justify-center gap-2 bg-cyan-500 hover:bg-cyan-600 text-gray-900 font-bold py-3 px-4 rounded-lg transition-all duration-300 transform hover:scale-[1.02] disabled:bg-gray-600 disabled:cursor-not-allowed disabled:transform-none disabled:opacity-50"
                    >
                        {isLoading ? (
                            <>
                                <svg className="animate-spin -ml-1 mr-3 h-5 w-5" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                                </svg>
                                Solving...
                            </>
                        ) : (
                            'Solve CAPTCHA'
                        )}
                    </button>
                    
                    {error && (
                        <div className="bg-red-900/50 border border-red-700 text-red-300 px-4 py-3 rounded-lg text-center" role="alert">
                            <p className="font-semibold">Error</p>
                            <p className="text-sm">{error}</p>
                        </div>
                    )}
                    
                    {(displayImageUrl || captchaText || isLoading) && !error && (
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-6 border-t border-gray-700">
                           <div className="flex flex-col items-center justify-center bg-gray-900/50 p-4 rounded-lg min-h-[120px]">
                                <h3 className="text-lg font-semibold text-gray-400 mb-3">Original Image</h3>
                                {isLoading && !captchaText && <div className="h-16 w-full bg-gray-700 animate-pulse rounded-md"></div>}
                                {displayImageUrl && <img src={displayImageUrl} alt="CAPTCHA to be solved" className="rounded-md max-h-24 object-contain border border-gray-600 p-1 bg-white"/>}
                           </div>

                           <div className="flex flex-col items-center justify-center bg-gray-900/50 p-4 rounded-lg min-h-[120px]">
                                <h3 className="text-lg font-semibold text-gray-400 mb-3">Extracted Text</h3>
                                {isLoading ? (
                                    <div className="h-10 w-40 bg-gray-700 animate-pulse rounded-md"></div>
                                ) : (
                                  captchaText ? (
                                    <div className="relative w-full">
                                        <p className="text-3xl font-mono tracking-widest text-cyan-300 text-center bg-gray-800 py-2 px-4 rounded-md w-full break-all">
                                            {captchaText}
                                        </p>
                                        <button onClick={handleCopyToClipboard} title="Copy to clipboard" className="absolute top-1/2 right-2 -translate-y-1/2 text-gray-400 hover:text-white transition">
                                            {isCopied ? <CheckIcon className="w-5 h-5 text-green-400" /> : <ClipboardIcon className="w-5 h-5"/>}
                                        </button>
                                    </div>
                                  ) : (displayImageUrl && <p className="text-gray-500">No text found.</p>)
                                )}
                           </div>
                        </div>
                    )}
                </main>
                 <footer className="text-center mt-8 text-sm text-gray-500 space-y-1">
                    <p>Powered by Google Gemini. For educational and accessibility purposes only.</p>
                    <p>
                        Note: Images are fetched securely through our backend to prevent browser issues.
                    </p>
                     <p>
                        Pro Tip: Automate with <code className="font-mono bg-gray-700 p-1 rounded-md text-xs text-gray-300">?imageUrl=...</code>.
                        Add <code className="font-mono bg-gray-700 p-1 rounded-md text-xs text-gray-300">&raw=true</code> for a plain text API response.
                    </p>
                </footer>
            </div>
        </div>
    );
};

export default App;