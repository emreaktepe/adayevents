import React, { useState, useEffect } from 'react';
import { supabase } from '../../lib/supabase';
import { useAuthStore } from '../../store/authStore';

interface DebugResult {
  auth_uid: string | null;
  my_user_id_result: string | null;
  is_alumni_result: boolean;
  is_admin_result: boolean;
  is_user_approved_alumni_result: boolean;
}

interface UserInfo {
  id: string;
  email: string;
  role: string;
  is_active: boolean;
}

interface AlumniInfo {
  id: string;
  user_id: string;
  first_name: string;
  last_name: string;
  admin_approval_status: string;
  onboarding_status: string;
}

const AuthDebug: React.FC = () => {
  const { user } = useAuthStore();
  const [debugResult, setDebugResult] = useState<DebugResult | null>(null);
  const [userInfo, setUserInfo] = useState<UserInfo | null>(null);
  const [alumniInfo, setAlumniInfo] = useState<AlumniInfo | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const runDebugTests = async () => {
    setLoading(true);
    setError(null);
    
    try {
      // Test auth functions individually since they may not be bundled
      const authUidResult = await supabase.from('users').select('id').eq('id', user?.id || '').limit(1);
      const myUserIdResult = await supabase.rpc('my_user_id');
      const isAlumniResult = await supabase.rpc('is_alumni');
      const isAdminResult = await supabase.rpc('is_admin');
      const isUserApprovedAlumniResult = await supabase.rpc('is_user_approved_alumni');
      
      const results: DebugResult = {
        auth_uid: authUidResult.data?.[0]?.id || null,
        my_user_id_result: myUserIdResult.data || null,
        is_alumni_result: isAlumniResult.data || false,
        is_admin_result: isAdminResult.data || false,
        is_user_approved_alumni_result: isUserApprovedAlumniResult.data || false
      };
      
      setDebugResult(results);

      // Test 2: Get user info from users table
      const { data: userData, error: userError } = await supabase
        .from('users')
        .select('id, email, role, is_active')
        .eq('id', user?.id)
        .single();
      
      if (!userError && userData) {
        setUserInfo(userData);
      }

      // Test 3: Get alumni info
      const { data: alumniData, error: alumniError } = await supabase
        .from('alumni')
        .select('id, user_id, first_name, last_name, admin_approval_status, onboarding_status')
        .eq('user_id', user?.id)
        .single();
      
      if (!alumniError && alumniData) {
        setAlumniInfo(alumniData);
      }

    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unknown error occurred');
      console.error('Debug test error:', err);
    }
    
    setLoading(false);
  };

  useEffect(() => {
    if (user) {
      runDebugTests();
    }
  }, [user]);

  if (!user) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="bg-white p-8 rounded-lg shadow-md">
          <h1 className="text-2xl font-bold text-red-600 mb-4">Authentication Required</h1>
          <p>You need to be logged in to view this debug page.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 p-8">
      <div className="max-w-4xl mx-auto">
        <div className="bg-white rounded-lg shadow-md p-6 mb-6">
          <h1 className="text-3xl font-bold text-gray-900 mb-6">Authentication Debug Panel</h1>
          
          <button
            onClick={runDebugTests}
            disabled={loading}
            className="bg-blue-600 text-white px-4 py-2 rounded-md hover:bg-blue-700 disabled:opacity-50 mb-6"
          >
            {loading ? 'Running Tests...' : 'Run Debug Tests'}
          </button>

          {error && (
            <div className="bg-red-50 border border-red-200 rounded-md p-4 mb-6">
              <h3 className="text-red-800 font-semibold">Error:</h3>
              <p className="text-red-700">{error}</p>
            </div>
          )}
        </div>

        {/* Frontend User Info */}
        <div className="bg-white rounded-lg shadow-md p-6 mb-6">
          <h2 className="text-xl font-semibold text-gray-900 mb-4">Frontend User Info</h2>
          <div className="bg-gray-50 p-4 rounded-md">
            <pre className="text-sm">
              {JSON.stringify({
                user_id: user?.id,
                email: user?.email,
                frontend_session_exists: !!user
              }, null, 2)}
            </pre>
          </div>
        </div>

        {/* Database Auth Functions Results */}
        {debugResult && (
          <div className="bg-white rounded-lg shadow-md p-6 mb-6">
            <h2 className="text-xl font-semibold text-gray-900 mb-4">Database Auth Functions Results</h2>
            <div className="bg-gray-50 p-4 rounded-md">
              <pre className="text-sm">
                {JSON.stringify(debugResult, null, 2)}
              </pre>
            </div>
            <div className="mt-4 space-y-2">
              {debugResult.auth_uid ? (
                <div className="text-green-600 font-semibold">✅ auth.uid() is working correctly</div>
              ) : (
                <div className="text-red-600 font-semibold">❌ auth.uid() is returning null - Authentication context issue</div>
              )}
              
              {debugResult.is_user_approved_alumni_result ? (
                <div className="text-green-600 font-semibold">✅ User is approved alumni - Can create job postings</div>
              ) : (
                <div className="text-orange-600 font-semibold">⚠️ User is not approved alumni - Cannot create job postings</div>
              )}

              {debugResult.my_user_id_result ? (
                <div className="text-green-600 font-semibold">✅ my_user_id() function working</div>
              ) : (
                <div className="text-red-600 font-semibold">❌ my_user_id() function not working</div>
              )}
            </div>
          </div>
        )}

        {/* Database User Info */}
        {userInfo && (
          <div className="bg-white rounded-lg shadow-md p-6 mb-6">
            <h2 className="text-xl font-semibold text-gray-900 mb-4">Database User Record</h2>
            <div className="bg-gray-50 p-4 rounded-md">
              <pre className="text-sm">
                {JSON.stringify(userInfo, null, 2)}
              </pre>
            </div>
          </div>
        )}

        {/* Database Alumni Info */}
        {alumniInfo && (
          <div className="bg-white rounded-lg shadow-md p-6 mb-6">
            <h2 className="text-xl font-semibold text-gray-900 mb-4">Database Alumni Record</h2>
            <div className="bg-gray-50 p-4 rounded-md">
              <pre className="text-sm">
                {JSON.stringify(alumniInfo, null, 2)}
              </pre>
            </div>
            <div className="mt-4">
              {alumniInfo.admin_approval_status === 'approved' ? (
                <div className="text-green-600 font-semibold">✅ Alumni status: APPROVED</div>
              ) : (
                <div className="text-orange-600 font-semibold">
                  ⚠️ Alumni status: {alumniInfo.admin_approval_status.toUpperCase()}
                </div>
              )}
            </div>
          </div>
        )}

        {/* Troubleshooting Recommendations */}
        <div className="bg-white rounded-lg shadow-md p-6">
          <h2 className="text-xl font-semibold text-gray-900 mb-4">Troubleshooting Steps</h2>
          <div className="space-y-3 text-sm">
            {!debugResult?.auth_uid && (
              <div className="bg-red-50 p-3 rounded-md border border-red-200">
                <strong>🔴 Critical: auth.uid() returning null</strong>
                <p className="mt-1">The authentication context is not available to database functions. This can happen if:</p>
                <ul className="mt-2 ml-4 list-disc space-y-1">
                  <li>The authentication functions need to be recreated</li>
                  <li>There's a session/JWT issue</li>
                  <li>Try logging out and back in</li>
                </ul>
              </div>
            )}
            
            {debugResult?.auth_uid && alumniInfo && alumniInfo.admin_approval_status !== 'approved' && (
              <div className="bg-yellow-50 p-3 rounded-md border border-yellow-200">
                <strong>🟡 Alumni approval needed</strong>
                <p className="mt-1">Your alumni status is "{alumniInfo.admin_approval_status}". You need admin approval to create job postings.</p>
              </div>
            )}
            
            {debugResult?.auth_uid && alumniInfo?.admin_approval_status === 'approved' && !debugResult.is_user_approved_alumni_result && (
              <div className="bg-blue-50 p-3 rounded-md border border-blue-200">
                <strong>🔵 Function logic issue</strong>
                <p className="mt-1">Your alumni record is approved but the is_alumni() function isn't recognizing it. The function may need to be recreated.</p>
              </div>
            )}

            {debugResult?.auth_uid && debugResult.is_user_approved_alumni_result && (
              <div className="bg-green-50 p-3 rounded-md border border-green-200">
                <strong>🟢 All systems working</strong>
                <p className="mt-1">Authentication is working correctly. You should be able to create job postings.</p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default AuthDebug; 