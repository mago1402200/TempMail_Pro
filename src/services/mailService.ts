import axios from 'axios';
import { Domain, Account, Message, MessageDetail } from '../types/mail';

const API_URL = 'https://api.mail.tm';

export const mailService = {
  async getDomains(): Promise<Domain[]> {
    const response = await axios.get(`${API_URL}/domains`);
    return response.data['hydra:member'];
  },

  async createAccount(address: string, password: string): Promise<Account> {
    const response = await axios.post(`${API_URL}/accounts`, {
      address,
      password,
    });
    return { ...response.data, password };
  },

  async getToken(address: string, password: string): Promise<string> {
    const response = await axios.post(`${API_URL}/token`, {
      address,
      password,
    });
    return response.data.token;
  },

  async getMessages(token: string, page = 1): Promise<Message[]> {
    const response = await axios.get(`${API_URL}/messages?page=${page}`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    return response.data['hydra:member'];
  },

  async getMessage(token: string, id: string): Promise<MessageDetail> {
    const response = await axios.get(`${API_URL}/messages/${id}`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    return response.data;
  },

  async deleteMessage(token: string, id: string): Promise<void> {
    await axios.delete(`${API_URL}/messages/${id}`, {
      headers: { Authorization: `Bearer ${token}` },
    });
  },

  async deleteAccount(token: string, id: string): Promise<void> {
    await axios.delete(`${API_URL}/accounts/${id}`, {
      headers: { Authorization: `Bearer ${token}` },
    });
  },
};
