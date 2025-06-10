// notificationService.js
// Simple notification service for showing toasts or alerts in the frontend

// You can replace this with a toast library like react-toastify if desired
export const notificationService = {
  success: (message) => {
    alert(message); // Replace with toast.success(message) if using a toast library
  },
  error: (message) => {
    alert(message); // Replace with toast.error(message) if using a toast library
  },
  info: (message) => {
    alert(message); // Replace with toast.info(message) if using a toast library
  },
}; 