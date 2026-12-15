import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { createServerApp } from '../src/app.js';
import { getTodayIsoDate } from '../src/data/seed-data.js';

describe('Blessed Bites REST API', () => {
  it('returns health and initial Blessed Bites Restaurant state', async () => {
    const { app } = createServerApp();

    const health = await request(app).get('/api/health');
    expect(health.status).toBe(200);
    expect(health.body.ok).toBe(true);

    const stateRes = await request(app).get('/api/state');
    expect(stateRes.status).toBe(200);
    expect(stateRes.body.profile.name).toBe('Blessed Bites Restaurant');
    expect(stateRes.body.tables).toHaveLength(3);
    expect(stateRes.body.menuItems).toHaveLength(10);
    expect(stateRes.body.reservations).toHaveLength(1);
  });

  it('authenticates customer & owner accounts and registers new customers', async () => {
    const { app } = createServerApp();

    const customerLogin = await request(app)
      .post('/api/auth/login')
      .send({ email: 'demo@gmail.com', password: 'demo123', role: 'customer' });
    expect(customerLogin.status).toBe(200);
    expect(customerLogin.body.user.name).toBe('Demo Guest');

    const ownEmailLogin = await request(app)
      .post('/api/auth/login')
      .send({ email: 'customuser@gmail.com', password: 'mypassword', role: 'customer' });
    expect(ownEmailLogin.status).toBe(200);
    expect(ownEmailLogin.body.user.email).toBe('customuser@gmail.com');

    const ownerLogin = await request(app)
      .post('/api/auth/login')
      .send({ email: 'admin@blessedbites.com', password: 'admin123', role: 'owner' });
    expect(ownerLogin.status).toBe(200);
    expect(ownerLogin.body.user.role).toBe('owner');

    const reg = await request(app)
      .post('/api/auth/register')
      .send({ name: 'Maya', email: 'maya@example.com', password: 'secret' });
    expect(reg.status).toBe(201);
    expect(reg.body.user.role).toBe('customer');
  });

  it('books, detects conflicts, and cancels reservations cleanly', async () => {
    const { app } = createServerApp();
    const today = getTodayIsoDate();

    const conflict = await request(app)
      .post('/api/reservations')
      .send({
        guestName: 'Conflict Guest',
        partySize: 4,
        date: today,
        timeSlot: '16:23',
        tableId: 'T2'
      });
    expect(conflict.status).toBe(409);

    const booked = await request(app)
      .post('/api/reservations')
      .send({
        guestName: 'Maya',
        guestEmail: 'maya@example.com',
        partySize: 2,
        date: today,
        timeSlot: '19:30',
        tableId: 'T1'
      });
    expect(booked.status).toBe(201);
    expect(booked.body.state.tables.find((t) => t.id === 'T1').status).toBe('reserved');

    const cancelled = await request(app)
      .post(`/api/reservations/${booked.body.reservation.id}/cancel`)
      .send({});
    expect(cancelled.status).toBe(200);
    expect(cancelled.body.state.tables.find((t) => t.id === 'T1').status).toBe('available');
  });

  it('supports menu CRUD, table management, profile update, and customer orders', async () => {
    const { app } = createServerApp();

    const addTable = await request(app)
      .post('/api/tables')
      .send({ number: 'Table 4', floor: 'Floor 2', capacity: 8 });
    expect(addTable.status).toBe(201);
    expect(addTable.body.state.tables).toHaveLength(4);

    const addDish = await request(app)
      .post('/api/menu')
      .send({ name: 'Saffron Cheesecake', category: 'Desserts', price: 260 });
    expect(addDish.status).toBe(201);
    expect(addDish.body.state.menuItems).toHaveLength(11);

    const order = await request(app)
      .post('/api/orders')
      .send({
        customerName: 'Demo Guest',
        customerEmail: 'demo@gmail.com',
        items: [{ id: 'M1', name: 'Truffle Mushroom Risotto', price: 189, quantity: 2 }]
      });
    expect(order.status).toBe(201);
    expect(order.body.order.total).toBe(378);

    const updateOrder = await request(app)
      .patch(`/api/orders/${order.body.order.id}/status`)
      .send({ status: 'Preparing' });
    expect(updateOrder.status).toBe(200);
    expect(updateOrder.body.order.status).toBe('Preparing');

    const profileRes = await request(app)
      .patch('/api/profile')
      .send({ phone: '+1 (555) 999-0000' });
    expect(profileRes.status).toBe(200);
    expect(profileRes.body.profile.phone).toBe('+1 (555) 999-0000');
  });
});
