
export const fetchLabels = async (
  blogId: string,
  accessToken: string
): Promise<string[]> => {
  // There's no direct endpoint for labels, so we fetch recent posts and aggregate their labels.
  // Fetching up to 150 recent posts should cover most commonly used labels.
  const url = `https://www.googleapis.com/blogger/v3/blogs/${blogId}/posts?maxResults=150&fields=items/labels`;

  try {
    const response = await fetch(url, {
      method: 'GET',
      headers: {
        'Authorization': `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
      },
    });

    if (!response.ok) {
        if (response.status === 401 || response.status === 403) {
            throw new Error("Authentication failed. Your Access Token is likely expired or invalid. Please get a new one.");
        }
        const errorData = await response.json();
        throw new Error(`Blogger API error: ${errorData.error.message} (Status: ${response.status})`);
    }

    const data = await response.json();
    const allLabels = new Set<string>();
    if (data.items) {
      data.items.forEach((post: { labels?: string[] }) => {
        if (post.labels) {
          post.labels.forEach(label => allLabels.add(label));
        }
      });
    }
    
    return Array.from(allLabels).sort();
  } catch (error) {
    console.error('Error fetching labels from Blogger:', error);
    throw error;
  }
};

export const postToBlogger = async (
  blogId: string,
  accessToken: string,
  title: string,
  content: string,
  labels?: string[]
): Promise<void> => {
  const url = `https://www.googleapis.com/blogger/v3/blogs/${blogId}/posts/`;
  
  const body: {
    kind: string;
    title: string;
    content: string;
    labels?: string[];
  } = {
    kind: 'blogger#post',
    title: title,
    content: content,
  };

  if (labels && labels.length > 0) {
    body.labels = labels;
  }

  try {
    const response = await fetch(url, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(body),
    });

    if (!response.ok) {
      if (response.status === 401 || response.status === 403) {
        throw new Error("Authentication failed. Your Access Token is likely expired or invalid. Please get a new one from the Google OAuth Playground.");
      }
      const errorData = await response.json();
      throw new Error(`Blogger API error: ${errorData.error.message} (Status: ${response.status})`);
    }

    // Success, no need to return data
  } catch (error) {
    console.error('Error posting to Blogger:', error);
    throw error;
  }
};
