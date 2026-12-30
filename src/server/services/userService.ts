import fs from 'fs';
import path from 'path';
import bcrypt from 'bcrypt';
import { User } from '../types';

export class UserService {
  private usersPath: string;

  constructor() {
    this.usersPath = path.join(__dirname, '../../../data/users.json');
    this.initializeUsers();
  }

  private initializeUsers(): void {
    if (!fs.existsSync(this.usersPath)) {
      fs.writeFileSync(this.usersPath, JSON.stringify({ users: [] }, null, 2));
    }
  }

  private getAllUsers(): User[] {
    const data = fs.readFileSync(this.usersPath, 'utf-8');
    return JSON.parse(data).users;
  }

  private saveUsers(users: User[]): void {
    fs.writeFileSync(this.usersPath, JSON.stringify({ users }, null, 2));
  }

  async createUser(username: string, email: string, password: string): Promise<User> {
    const users = this.getAllUsers();

    // Check if user already exists
    if (users.find(u => u.email === email || u.username === username)) {
      throw new Error('User already exists');
    }

    // Hash password
    const hashedPassword = await bcrypt.hash(password, 10);

    const newUser: User = {
      id: Date.now().toString() + Math.random(),
      username,
      email,
      password: hashedPassword,
      createdAt: new Date().toISOString()
    };

    users.push(newUser);
    this.saveUsers(users);

    return newUser;
  }

  async validateUser(email: string, password: string): Promise<User | null> {
    const users = this.getAllUsers();
    const user = users.find(u => u.email === email);

    if (!user) {
      return null;
    }

    const isValid = await bcrypt.compare(password, user.password);
    return isValid ? user : null;
  }

  getUserById(userId: string): User | null {
    const users = this.getAllUsers();
    return users.find(u => u.id === userId) || null;
  }

  getUserByEmail(email: string): User | null {
    const users = this.getAllUsers();
    return users.find(u => u.email === email) || null;
  }
}