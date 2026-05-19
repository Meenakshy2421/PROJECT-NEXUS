import React, { useEffect } from 'react';
import { useParams } from 'react-router-dom';
import { useRoomStore } from '../store/roomStore';
import { useDeviceStore } from '../store/deviceStore';
import RoomDashboard from '../components/RoomDashboard';
import { io } from 'socket.io-client';
import { useAuthStore } from '../store/authStore';

const RoomPage = () => {
  const { roomId } = useParams();
  const { rooms, fetchRooms } = useRoomStore();
  const { devices, fetchDevices, websocketUpdateDevice } = useDeviceStore();
  const { user } = useAuthStore();

  useEffect(() => {
    fetchRooms();
    fetchDevices();

    const socket = io(import.meta.env.VITE_API_URL?.replace('/api', '') || 'http://localhost:3001');
    if (user?.id) {
      socket.emit('join_user_stream', user.id);
    }
    socket.on('deviceUpdate', (deviceData: any) => {
      websocketUpdateDevice(deviceData);
    });

    return () => {
      socket.disconnect();
    };
  }, [fetchRooms, fetchDevices, user, websocketUpdateDevice]);

  const room = rooms.find(r => r.id === roomId);
  const roomDevices = devices.filter(d => d.roomId === roomId);

  if (!room) return <div className="p-8 text-white">Loading room...</div>;

  return <RoomDashboard room={room} devices={roomDevices} />;
};

export default RoomPage;
