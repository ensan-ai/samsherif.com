import {sqliteTable,text,integer} from 'drizzle-orm/sqlite-core'
export const records=sqliteTable("records",{id:text('id').primaryKey(),body:text('body').notNull(),rev:integer('rev').notNull()})
export const readers=sqliteTable('readers',{id:text('id').primaryKey(),email:text('email').notNull(),lang:text('lang').notNull(),created:integer('created').notNull()})
