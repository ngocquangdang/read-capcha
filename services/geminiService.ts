/**
 * Solves a CAPTCHA by calling our secure serverless API endpoint.
 * @param imageUrl The URL of the image to solve.
 * @returns A promise that resolves to the extracted text.
 */
export const solveCaptcha = async (imageUrl: string): Promise<string> => {
    try {
        const response = await fetch('/api/solve', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({ imageUrl }),
        });

        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.error || `Request failed with status ${response.status}`);
        }

        return data.text;

    } catch (error) {
        console.error("Error calling solver API:", error);
        if (error instanceof Error) {
            // Provide a user-friendly message
            throw new Error(`Failed to solve CAPTCHA: ${error.message}`);
        }
        throw new Error("An unknown error occurred while contacting the solver service.");
    }
};