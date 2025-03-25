
import { ReactNode } from 'react';
import Header from './Header';
import { useIsMobile } from '@/hooks/use-mobile';

type LayoutProps = {
  children: ReactNode;
};

const Layout = ({ children }: LayoutProps) => {
  const isMobile = useIsMobile();
  
  return (
    <div className="min-h-screen flex flex-col">
      <Header />
      <main className="flex-1 mt-16">
        {children}
      </main>
      <footer className={`py-2 ${isMobile ? 'py-2' : 'py-6'} bg-secondary/50 backdrop-blur-sm`}>
        <div className="container max-w-7xl mx-auto px-4">
          <div className="flex flex-col md:flex-row justify-between items-center">
            <div className="mb-2 md:mb-0">
              <p className={`${isMobile ? 'text-xs' : 'text-sm'} text-muted-foreground`}>
                &copy; {new Date().getFullYear()} BlazeWays
              </p>
            </div>
            {!isMobile && (
              <div className="flex flex-col sm:flex-row gap-4 text-sm text-muted-foreground">
                <a href="#" className="hover:text-foreground transition-colors">Terms of Service</a>
                <a href="#" className="hover:text-foreground transition-colors">Privacy Policy</a>
                <a href="#" className="hover:text-foreground transition-colors">Emergency Contacts</a>
              </div>
            )}
          </div>
        </div>
      </footer>
    </div>
  );
};

export default Layout;
