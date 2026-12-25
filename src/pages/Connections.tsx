import { useState, useEffect, ReactNode } from 'react';
import { Clock, RotateCcw, UserMinus, Users } from 'lucide-react';
import { auth } from '../lib/firebase';
import {
  sendConnectionRequest,
  getSentRequests,
  getReceivedRequests,
  getConnections,
  acceptConnectionRequest,
  rejectConnectionRequest,
  removeConnection,
  sendResetRequest,
  getSentResetRequests,
  getReceivedResetRequests,
  acceptResetRequest,
  rejectResetRequest,
  cancelResetRequest,
  ConnectionRequest,
  Connection,
  ResetRequest
} from '../lib/firestoreHelpers';
import { CATEGORIES, CategoryType } from '../types/categories';
import Avatar from '../components/Avatar';
import Toast from '../components/Toast';
import ConfirmModal from '../components/ConfirmModal';
import ResetMatchesModal from '../components/ResetMatchesModal';
import Spinner from '../components/Spinner';

const categoryName = (id: string) => CATEGORIES.find((c) => c.id === id)?.name ?? id;

function Group({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="mt-6">
      <h2 className="mb-2.5 text-[17px] font-semibold tracking-tight">{title}</h2>
      <div className="panel divide-y divide-gray-100">{children}</div>
    </section>
  );
}

function Row({ name, detail, children }: { name: string; detail: string; children: ReactNode }) {
  return (
    <div className="flex items-center gap-3 px-4 py-3.5">
      <Avatar name={name} friend className="h-11 w-11 text-[17px]" />
      <div className="min-w-0 flex-1">
        <p className="truncate text-[16px] font-semibold tracking-tight">{name}</p>
        <p className="text-[14px] leading-snug text-gray-500">{detail}</p>
      </div>
      <div className="flex shrink-0 gap-2">{children}</div>
    </div>
  );
}

export default function Connections() {
  const [username, setUsername] = useState('');
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [sentRequests, setSentRequests] = useState<ConnectionRequest[]>([]);
  const [receivedRequests, setReceivedRequests] = useState<ConnectionRequest[]>([]);
  const [connections, setConnections] = useState<Connection[]>([]);
  const [sentResetRequests, setSentResetRequests] = useState<ResetRequest[]>([]);
  const [receivedResetRequests, setReceivedResetRequests] = useState<ResetRequest[]>([]);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' | 'info' } | null>(null);
  const [actionRequest, setActionRequest] = useState<{ id: string; action: 'accept' | 'reject' } | null>(null);
  const [resetActionRequest, setResetActionRequest] = useState<{ id: string; action: 'accept' | 'reject' } | null>(null);
  const [resetModalOpen, setResetModalOpen] = useState(false);
  const [selectedFriend, setSelectedFriend] = useState<{ userId: string; name: string } | null>(null);
  const [connectionToRemove, setConnectionToRemove] = useState<{ userId: string; name: string } | null>(null);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    if (!auth.currentUser) return;

    try {
      const [sent, received, conns, sentResets, receivedResets] = await Promise.all([
        getSentRequests(),
        getReceivedRequests(),
        getConnections(),
        getSentResetRequests(),
        getReceivedResetRequests()
      ]);

      setSentRequests(sent);
      setReceivedRequests(received);
      setConnections(conns);
      setSentResetRequests(sentResets);
      setReceivedResetRequests(receivedResets);
    } catch (error) {
      console.error('Error loading data:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleSendRequest = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!username.trim() || sending) return;

    setSending(true);

    try {
      const result = await sendConnectionRequest(username.trim());
      
      if (result === 'connected') {
        setToast({ 
          message: `You're now connected with @${username}! They had already sent you a request.`, 
          type: 'success' 
        });
      } else {
        setToast({ 
          message: `Connection request sent to @${username}!`, 
          type: 'success' 
        });
      }
      
      setUsername('');
      await loadData();
    } catch (error: any) {
      setToast({ message: error.message || 'Failed to send request', type: 'error' });
    } finally {
      setSending(false);
    }
  };

  const handleAccept = async () => {
    if (!actionRequest || actionRequest.action !== 'accept') return;

    try {
      await acceptConnectionRequest(actionRequest.id);
      setToast({ message: 'Connection request accepted!', type: 'success' });
      await loadData();
    } catch (error: any) {
      setToast({ message: error.message || 'Failed to accept request', type: 'error' });
    } finally {
      setActionRequest(null);
    }
  };

  const handleReject = async () => {
    if (!actionRequest || actionRequest.action !== 'reject') return;

    try {
      await rejectConnectionRequest(actionRequest.id);
      setToast({ message: 'Connection request rejected', type: 'info' });
      await loadData();
    } catch (error: any) {
      setToast({ message: error.message || 'Failed to reject request', type: 'error' });
    } finally {
      setActionRequest(null);
    }
  };

  const handleSendResetRequest = async (userId: string, category: CategoryType) => {
    try {
      await sendResetRequest(userId, category);
      setToast({ 
        message: `Reset request sent! Your friend will be notified.`, 
        type: 'success' 
      });
      await loadData();
    } catch (error: any) {
      setToast({ message: error.message || 'Failed to send reset request', type: 'error' });
      throw error; // Re-throw so modal can handle it
    }
  };

  const handleAcceptResetRequest = async () => {
    if (!resetActionRequest || resetActionRequest.action !== 'accept') return;

    try {
      await acceptResetRequest(resetActionRequest.id);
      setToast({ 
        message: 'Matches reset! You can now swipe fresh together.', 
        type: 'success' 
      });
      await loadData();
    } catch (error: any) {
      setToast({ message: error.message || 'Failed to accept reset request', type: 'error' });
    } finally {
      setResetActionRequest(null);
    }
  };

  const handleRejectResetRequest = async () => {
    if (!resetActionRequest || resetActionRequest.action !== 'reject') return;

    try {
      await rejectResetRequest(resetActionRequest.id);
      setToast({ message: 'Reset request declined', type: 'info' });
      await loadData();
    } catch (error: any) {
      setToast({ message: error.message || 'Failed to decline request', type: 'error' });
    } finally {
      setResetActionRequest(null);
    }
  };

  const handleCancelResetRequest = async (requestId: string) => {
    try {
      await cancelResetRequest(requestId);
      setToast({ message: 'Reset request cancelled', type: 'info' });
      await loadData();
    } catch (error: any) {
      setToast({ message: error.message || 'Failed to cancel request', type: 'error' });
    }
  };

  const openResetModal = (userId: string, name: string) => {
    setSelectedFriend({ userId, name });
    setResetModalOpen(true);
  };

  const closeResetModal = () => {
    setResetModalOpen(false);
    setSelectedFriend(null);
  };

  const handleRemoveConnection = async () => {
    if (!connectionToRemove) return;

    try {
      await removeConnection(connectionToRemove.userId);
      setToast({ 
        message: `You are no longer connected with ${connectionToRemove.name}`, 
        type: 'info' 
      });
      await loadData();
    } catch (error: any) {
      setToast({ message: error.message || 'Failed to remove connection', type: 'error' });
    } finally {
      setConnectionToRemove(null);
    }
  };

  if (loading) return <Spinner />;

  const smallButton = 'h-10 rounded-full px-4 text-[14px] font-semibold transition active:scale-95';

  return (
    <main className="flex-1 pb-8">
      <div className="page max-w-2xl">
        <h1 className="page-title">Friends</h1>
        <p className="mb-4 text-gray-500">You match with people you know</p>

        <form onSubmit={handleSendRequest} className="relative">
          <input
            type="text"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            className="input-field h-14 rounded-full border-transparent pl-5 pr-28 shadow-card"
            placeholder="Add by username"
            disabled={sending}
          />
          <button
            type="submit"
            disabled={sending || !username.trim()}
            className={`${smallButton} absolute right-2 top-2 bg-ink text-white disabled:bg-gray-200 disabled:text-gray-500`}
          >
            {sending ? 'Sending' : 'Send'}
          </button>
        </form>

        {receivedRequests.length > 0 && (
          <Group title="Wants to connect">
            {receivedRequests.map((request) => (
              <Row key={request.id} name={request.fromDisplayName} detail={`@${request.fromUsername}`}>
                <button onClick={() => setActionRequest({ id: request.id, action: 'reject' })} className={`${smallButton} bg-gray-100 text-gray-700`}>
                  Decline
                </button>
                <button onClick={() => setActionRequest({ id: request.id, action: 'accept' })} className={`${smallButton} bg-ink text-white`}>
                  Accept
                </button>
              </Row>
            ))}
          </Group>
        )}

        {receivedResetRequests.length > 0 && (
          <Group title="Start over together?">
            {receivedResetRequests.map((request) => (
              <Row key={request.id} name={request.fromDisplayName} detail={`Clear matches and swipes: ${categoryName(request.category)}`}>
                <button onClick={() => setResetActionRequest({ id: request.id, action: 'reject' })} className={`${smallButton} bg-gray-100 text-gray-700`}>
                  Decline
                </button>
                <button onClick={() => setResetActionRequest({ id: request.id, action: 'accept' })} className={`${smallButton} bg-ink text-white`}>
                  Reset
                </button>
              </Row>
            ))}
          </Group>
        )}

        {connections.length === 0 ? (
          <div className="py-16 text-center text-gray-500">
            <Users size={34} strokeWidth={1.8} className="mx-auto mb-3 text-gray-400" />
            No friends yet. Send a request to start matching.
          </div>
        ) : (
          <Group title="Your friends">
            {connections.map((connection) => (
              <Row key={connection.connectedUserId} name={connection.connectedDisplayName} detail={`@${connection.connectedUsername}`}>
                <button
                  onClick={() => openResetModal(connection.connectedUserId, connection.connectedDisplayName)}
                  className="btn-icon"
                  title="Reset matches"
                  aria-label={`Reset matches with ${connection.connectedDisplayName}`}
                >
                  <RotateCcw size={17} strokeWidth={2.2} />
                </button>
                <button
                  onClick={() => setConnectionToRemove({ userId: connection.connectedUserId, name: connection.connectedDisplayName })}
                  className="btn-icon"
                  title="Remove connection"
                  aria-label={`Remove ${connection.connectedDisplayName}`}
                >
                  <UserMinus size={17} strokeWidth={2.2} />
                </button>
              </Row>
            ))}
          </Group>
        )}

        {(sentRequests.length > 0 || sentResetRequests.length > 0) && (
          <Group title="Waiting for an answer">
            {sentRequests.map((request) => (
              <Row key={request.id} name={request.toUsername} detail="Connection request sent">
                <Clock size={18} className="text-gray-400" />
              </Row>
            ))}
            {sentResetRequests.map((request) => (
              <Row key={request.id} name={request.toDisplayName} detail={`Reset ${categoryName(request.category)}`}>
                <button onClick={() => handleCancelResetRequest(request.id)} className={`${smallButton} bg-gray-100 text-gray-700`} title="Cancel request">
                  Cancel
                </button>
              </Row>
            ))}
          </Group>
        )}
      </div>

      {/* Reset Matches Modal */}
      {selectedFriend && (
        <ResetMatchesModal
          isOpen={resetModalOpen}
          friendName={selectedFriend.name}
          friendUserId={selectedFriend.userId}
          onClose={closeResetModal}
          onSendRequest={handleSendResetRequest}
        />
      )}

      {/* Modals */}
      <ConfirmModal
        isOpen={actionRequest?.action === 'accept'}
        title="Accept Connection?"
        message="You'll be able to see matches and share recommendations with this user."
        confirmText="Accept"
        cancelText="Cancel"
        onConfirm={handleAccept}
        onCancel={() => setActionRequest(null)}
        type="info"
      />

      <ConfirmModal
        isOpen={actionRequest?.action === 'reject'}
        title="Reject Connection?"
        message="This request will be declined."
        confirmText="Reject"
        cancelText="Cancel"
        onConfirm={handleReject}
        onCancel={() => setActionRequest(null)}
        type="warning"
      />

      <ConfirmModal
        isOpen={resetActionRequest?.action === 'accept'}
        title="Accept Reset Request?"
        message="This will delete all mutual matches and swipes for this category with your friend. You'll both be able to swipe fresh on these items."
        confirmText="Accept & Reset"
        cancelText="Cancel"
        onConfirm={handleAcceptResetRequest}
        onCancel={() => setResetActionRequest(null)}
        type="warning"
      />

      <ConfirmModal
        isOpen={resetActionRequest?.action === 'reject'}
        title="Decline Reset Request?"
        message="Your friend's reset request will be declined."
        confirmText="Decline"
        cancelText="Cancel"
        onConfirm={handleRejectResetRequest}
        onCancel={() => setResetActionRequest(null)}
        type="info"
      />

      <ConfirmModal
        isOpen={connectionToRemove !== null}
        title="Remove Connection?"
        message={`Are you sure you want to remove ${connectionToRemove?.name || 'this user'} from your connections? You will no longer see each other's matches or contributions.`}
        confirmText="Remove"
        cancelText="Cancel"
        onConfirm={handleRemoveConnection}
        onCancel={() => setConnectionToRemove(null)}
        type="warning"
      />

      {/* Toast */}
      {toast && (
        <Toast
          isOpen={true}
          message={toast.message}
          type={toast.type}
          onClose={() => setToast(null)}
        />
      )}
    </main>
  );
}
