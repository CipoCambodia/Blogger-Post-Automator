import React, { useState, useCallback, useEffect } from 'react';
import { generateBlogPost } from './services/geminiService';
import { postToBlogger, fetchLabels } from './services/bloggerService';
import { BlogPost } from './types';
import { InputField } from './components/InputField';
import { Button } from './components/Button';
import { SparklesIcon, UploadIcon, KeyIcon, FingerPrintIcon, ImageIcon, XMarkIcon, TagIcon } from './components/Icons';

const App: React.FC = () => {
  const [topic, setTopic] = useState<string>('');
  const [imagePrompt, setImagePrompt] = useState<string>('');
  
  const [blogId, setBlogId] = useState<string>(() => localStorage.getItem('bloggerBlogId') || '');
  const [accessToken, setAccessToken] = useState<string>(() => localStorage.getItem('bloggerAccessToken') || '');

  const [generatedPost, setGeneratedPost] = useState<BlogPost | null>(null);
  
  const [isGenerating, setIsGenerating] = useState<boolean>(false);
  const [isPosting, setIsPosting] = useState<boolean>(false);
  const [isFetchingLabels, setIsFetchingLabels] = useState<boolean>(false);

  const [availableLabels, setAvailableLabels] = useState<string[]>([]);
  const [selectedLabels, setSelectedLabels] = useState<string[]>([]);
  
  const [error, setError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  useEffect(() => {
    localStorage.setItem('bloggerBlogId', blogId);
  }, [blogId]);

  useEffect(() => {
    localStorage.setItem('bloggerAccessToken', accessToken);
  }, [accessToken]);

  const handleGeneratePost = useCallback(async () => {
    if (!topic) {
      setError('Please enter a topic to generate a post.');
      return;
    }
    setError(null);
    setSuccessMessage(null);
    setGeneratedPost(null);
    setIsGenerating(true);

    try {
      const post = await generateBlogPost(topic, imagePrompt);
      setGeneratedPost(post);
    } catch (err: any) {
      setError(err.message || 'An unknown error occurred during generation.');
    } finally {
      setIsGenerating(false);
    }
  }, [topic, imagePrompt]);

  const handleFetchLabels = useCallback(async () => {
    if (!blogId || !accessToken) {
        setError('Please provide Blog ID and Access Token to fetch labels.');
        return;
    }
    setError(null);
    setSuccessMessage(null);
    setIsFetchingLabels(true);
    try {
        const labels = await fetchLabels(blogId, accessToken);
        setAvailableLabels(labels);
        if (labels.length === 0) {
            setSuccessMessage("No existing labels found. You can add new ones in Blogger.");
        } else {
             setSuccessMessage(`Successfully fetched ${labels.length} labels.`);
        }
    } catch (err: any) {
        setError(err.message || 'An unknown error occurred while fetching labels.');
    } finally {
        setIsFetchingLabels(false);
    }
  }, [blogId, accessToken]);

  const handleLabelToggle = (label: string) => {
    setSelectedLabels(prev =>
        prev.includes(label)
            ? prev.filter(l => l !== label)
            : [...prev, label]
    );
  };

  const handlePostToBlogger = useCallback(async () => {
    if (!blogId || !accessToken || !generatedPost) {
      setError('Please provide Blog ID, Access Token, and generate content before posting.');
      return;
    }
    setError(null);
    setSuccessMessage(null);
    setIsPosting(true);

    try {
      const finalContent = generatedPost.featuredImage
        ? `<div style="text-align: center;"><img src="data:image/jpeg;base64,${generatedPost.featuredImage}" alt="${generatedPost.title}" style="max-width:100%; height:auto; margin-bottom: 20px; border-radius: 8px;" /></div>${generatedPost.content}`
        : generatedPost.content;

      await postToBlogger(blogId, accessToken, generatedPost.title, finalContent, selectedLabels);
      setSuccessMessage('Successfully posted to Blogger!');
      setGeneratedPost(null);
      setTopic('');
      setImagePrompt('');
      setSelectedLabels([]);
    } catch (err: any) {
      setError(err.message || 'An unknown error occurred while posting.');
    } finally {
      setIsPosting(false);
    }
  }, [blogId, accessToken, generatedPost, selectedLabels]);

  return (
    <div className="min-h-screen bg-gray-900 text-gray-200 font-sans p-4 sm:p-6 lg:p-8">
      <div className="max-w-4xl mx-auto">
        <header className="text-center mb-10">
          <h1 className="text-4xl sm:text-5xl font-extrabold text-transparent bg-clip-text bg-gradient-to-r from-indigo-400 to-purple-500">
            Blogger Post Automator
          </h1>
          <p className="mt-4 text-lg text-gray-400">
            Generate and publish high-quality blog posts in seconds with AI.
          </p>
        </header>

        <main className="space-y-8">
          {error && (
            <div className="bg-red-900/50 border border-red-700 text-red-300 px-4 py-3 rounded-lg relative" role="alert">
              <strong className="font-bold">Error: </strong>
              <span className="block sm:inline">{error}</span>
            </div>
          )}
          {successMessage && (
            <div className="bg-green-900/50 border border-green-700 text-green-300 px-4 py-3 rounded-lg relative" role="alert">
              <strong className="font-bold">Success: </strong>
              <span className="block sm:inline">{successMessage}</span>
            </div>
          )}

          {/* Step 1: Configuration */}
          <section className="bg-gray-800/50 p-6 rounded-xl shadow-2xl border border-gray-700">
            <h2 className="text-2xl font-bold mb-4 text-purple-400 flex items-center gap-2">
              <span className="bg-purple-500/20 p-2 rounded-full"><KeyIcon className="w-5 h-5" /></span>
              Step 1: Blogger Configuration
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <InputField
                label="Blogger Blog ID"
                id="blogId"
                type="text"
                placeholder="Enter your Blog ID"
                value={blogId}
                onChange={(e) => setBlogId(e.target.value)}
                icon={<FingerPrintIcon className="w-5 h-5 text-gray-400"/>}
              />
              <div className="relative">
                 <InputField
                    label="Blogger OAuth 2.0 Access Token"
                    id="accessToken"
                    type="password"
                    placeholder="Enter your access token"
                    value={accessToken}
                    onChange={(e) => setAccessToken(e.target.value)}
                    icon={<KeyIcon className="w-5 h-5 text-gray-400"/>}
                  />
                  {accessToken && (
                     <button
                        onClick={() => setAccessToken('')}
                        className="absolute right-3 top-9 text-gray-400 hover:text-white transition-colors duration-200"
                        aria-label="Clear access token"
                     >
                        <XMarkIcon className="w-5 h-5" />
                     </button>
                  )}
              </div>
            </div>
            <div className="mt-4">
                <Button 
                    onClick={handleFetchLabels} 
                    isLoading={isFetchingLabels} 
                    disabled={!blogId || !accessToken}
                    icon={<TagIcon className="w-5 h-5"/>}
                >
                    Fetch Labels
                </Button>
            </div>
            <p className="mt-4 text-xs text-gray-500">
                Your credentials are saved in your browser's local storage for convenience. To get a temporary token, visit the <a href="https://developers.google.com/oauthplayground" target="_blank" rel="noopener noreferrer" className="text-indigo-400 hover:underline">Google OAuth 2.0 Playground</a>, authorize the Blogger API v3 (`https://www.googleapis.com/auth/blogger`), and copy the access token.
            </p>
          </section>


          {/* Step 2: Generation */}
          <section className="bg-gray-800/50 p-6 rounded-xl shadow-2xl border border-gray-700">
            <h2 className="text-2xl font-bold mb-4 text-indigo-400 flex items-center gap-2">
              <span className="bg-indigo-500/20 p-2 rounded-full"><SparklesIcon className="w-5 h-5" /></span>
              Step 2: Generate Content
            </h2>
            <div className="space-y-4">
              <InputField
                label="Blog Post Topic"
                id="topic"
                type="text"
                placeholder="e.g., 'The Future of Renewable Energy'"
                value={topic}
                onChange={(e) => setTopic(e.target.value)}
                disabled={isGenerating}
              />
               <InputField
                label="Featured Image Prompt (Optional)"
                id="imagePrompt"
                type="text"
                placeholder="e.g., 'Solar panels in a lush green field with a bright sun'"
                value={imagePrompt}
                onChange={(e) => setImagePrompt(e.target.value)}
                icon={<ImageIcon className="w-5 h-5 text-gray-400"/>}
                disabled={isGenerating}
              />
              <Button onClick={handleGeneratePost} isLoading={isGenerating}>
                Generate Post & Image
              </Button>
            </div>
          </section>

          {/* Step 3: Preview and Post */}
          {generatedPost && (
            <div className="space-y-8 animate-fade-in">
              <section className="bg-gray-800/50 p-6 rounded-xl shadow-2xl border border-gray-700">
                <h2 className="text-2xl font-bold mb-4 text-green-400 flex items-center gap-2">
                  <span className="bg-green-500/20 p-2 rounded-full"><UploadIcon className="w-5 h-5" /></span>
                  Step 3: Preview & Post
                </h2>
                <div className="bg-gray-900 p-4 rounded-lg border border-gray-700 max-h-[40rem] overflow-y-auto">
                    {generatedPost.featuredImage && (
                      <img
                        src={`data:image/jpeg;base64,${generatedPost.featuredImage}`}
                        alt={generatedPost.title}
                        className="w-full h-auto rounded-md mb-6 shadow-lg object-cover"
                      />
                    )}
                    <h3 className="text-xl font-bold mb-2 text-gray-100">{generatedPost.title}</h3>
                    <div className="prose prose-invert text-gray-300" dangerouslySetInnerHTML={{ __html: generatedPost.content }} />
                </div>

                {availableLabels.length > 0 && (
                    <div className="mt-6">
                        <h4 className="text-lg font-semibold mb-3 text-gray-300 flex items-center gap-2">
                            <TagIcon className="w-5 h-5" />
                            Assign Labels
                        </h4>
                        <div className="flex flex-wrap gap-2">
                            {availableLabels.map(label => (
                                <button
                                    key={label}
                                    onClick={() => handleLabelToggle(label)}
                                    className={`px-3 py-1 text-sm font-medium rounded-full transition-colors duration-200 ${
                                        selectedLabels.includes(label)
                                        ? 'bg-indigo-500 text-white'
                                        : 'bg-gray-700 hover:bg-gray-600 text-gray-300'
                                    }`}
                                >
                                    {label}
                                </button>
                            ))}
                        </div>
                    </div>
                )}

                <div className="mt-6">
                  <Button
                    onClick={handlePostToBlogger}
                    isLoading={isPosting}
                    disabled={!blogId || !accessToken || isGenerating}
                    icon={<UploadIcon className="w-5 h-5"/>}
                  >
                    Post to Blogger
                  </Button>
                </div>
              </section>
            </div>
          )}
        </main>
      </div>
    </div>
  );
};

export default App;
