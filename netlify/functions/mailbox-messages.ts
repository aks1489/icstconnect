import { Handler } from '@netlify/functions';
import { createClient } from '@supabase/supabase-js';

const headers = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'Content-Type, Authorization',
  'Access-Control-Allow-Methods': 'GET, OPTIONS',
  'Content-Type': 'application/json',
};

const handler: Handler = async (event) => {
  if (event.httpMethod === 'OPTIONS') {
    return { statusCode: 204, headers, body: '' };
  }

  if (event.httpMethod !== 'GET') {
    return {
      statusCode: 405,
      headers,
      body: JSON.stringify({ success: false, error: 'Method Not Allowed' }),
    };
  }

  const supabaseUrl = process.env.VITE_SUPABASE_URL || process.env.SUPABASE_URL || '';
  const supabaseAnonKey = process.env.VITE_SUPABASE_ANON_KEY || process.env.SUPABASE_ANON_KEY || '';
  if (!supabaseUrl || !supabaseAnonKey) {
    return {
      statusCode: 500,
      headers,
      body: JSON.stringify({ success: false, error: 'Supabase configuration missing' }),
    };
  }

  const folder = event.queryStringParameters?.folder || 'inbox';
  const rawSearch = (event.queryStringParameters?.search || '').trim();
  const cleanSearch = rawSearch.replace(/[(),]/g, ' ').trim();

  try {
    const supabase = createClient(supabaseUrl, supabaseAnonKey);

    let query = supabase
      .from('institution_emails')
      .select('*')
      .order('received_at', { ascending: false });

    if (folder === 'starred') {
      query = query.eq('is_starred', true).neq('folder', 'trash');
    } else {
      query = query.eq('folder', folder);
    }

    if (cleanSearch) {
      query = query.or(
        `subject.ilike.%${cleanSearch}%,from_name.ilike.%${cleanSearch}%,from_email.ilike.%${cleanSearch}%,to_email.ilike.%${cleanSearch}%,snippet.ilike.%${cleanSearch}%`
      );
    }

    const [{ data, error }, { count: unreadCount }] = await Promise.all([
      query.limit(50),
      supabase
        .from('institution_emails')
        .select('*', { count: 'exact', head: true })
        .eq('folder', 'inbox')
        .eq('is_read', false),
    ]);

    if (error) {
      return {
        statusCode: 500,
        headers,
        body: JSON.stringify({ success: false, error: error.message }),
      };
    }

    return {
      statusCode: 200,
      headers,
      body: JSON.stringify({
        success: true,
        folder,
        total: data?.length || 0,
        unreadCount: unreadCount || 0,
        messages: data || [],
      }),
    };
  } catch (err: any) {
    return {
      statusCode: 500,
      headers,
      body: JSON.stringify({ success: false, error: err.message || 'Failed to fetch messages' }),
    };
  }
};

export { handler };
