export const generateMockData = () => {
  const now = new Date();
  const history = [];
  
  // Generate 24 hours of mock history
  for (let i = 24; i >= 0; i--) {
    const time = new Date(now.getTime() - i * 60 * 60 * 1000);
    history.push({
      time: time.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      suhu_udara: 25 + Math.random() * 10,
      kelembapan_udara: 50 + Math.random() * 30,
      kelembapan_tanah: 40 + Math.random() * 40,
      kecepatan_angin: Math.random() * 10
    });
  }

  return {
    latest: {
      device_id: "AGS-001",
      timestamp: now.toISOString(),
      suhu_udara: 32.9,
      kelembapan_udara: 53,
      kelembapan_tanah: 65,
      kecepatan_angin: 6.4,
      status_pompa: "off",
      mode_irigasi: "auto",
      battery_status: "normal",
      sensor_online: true,
      last_update: now.toLocaleTimeString()
    },
    history
  };
};

export const subscribeToSensorData = (callback) => {
  // Simulate WebSocket/Polling real-time updates every 3 seconds
  const interval = setInterval(() => {
    const now = new Date();
    const newData = {
      device_id: "AGS-001",
      timestamp: now.toISOString(),
      suhu_udara: parseFloat((30 + Math.random() * 5).toFixed(1)),
      kelembapan_udara: Math.floor(50 + Math.random() * 10),
      kelembapan_tanah: Math.floor(60 + Math.random() * 15),
      kecepatan_angin: parseFloat((4 + Math.random() * 4).toFixed(1)),
      status_pompa: Math.random() > 0.8 ? "on" : "off",
      mode_irigasi: "auto",
      battery_status: "normal",
      sensor_online: true,
      last_update: now.toLocaleTimeString()
    };
    callback(newData);
  }, 3000);
  
  return () => clearInterval(interval);
};
